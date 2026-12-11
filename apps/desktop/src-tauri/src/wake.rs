//! Hands-free wake word ("Hey Wispr", or any phrase the user types).
//!
//! Runs a tiny streaming keyword-spotting model (sherpa-onnx KWS zipformer, ~6 MB, bundled under
//! `runtimes/kws/`) through the sherpa-onnx C API that already ships with the Parakeet runtime.
//! Audio never leaves the PC and nothing is recorded: samples are fed to the spotter and dropped.
//!
//! The C API is loaded at runtime, so a missing or mismatched runtime only disables the wake word
//! instead of stopping the app from starting. The struct layouts below mirror sherpa-onnx v2.0.4
//! (`c-api.h`); `scripts/fetch-runtimes.sh` pins that version.

use anyhow::{anyhow, Context, Result};
use std::collections::HashMap;
use std::ffi::{c_char, c_float, CStr, CString};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::thread::JoinHandle;
use std::time::{Duration, Instant};

// ------------------------------------------------------------------ tokenizer

/// Word pieces and their log-probabilities from the KWS model's SentencePiece (unigram) model.
const VOCAB: &str = include_str!("../assets/kws-bpe.vocab");
const WORD_START: char = '\u{2581}'; // ▁

struct Vocab {
    scores: HashMap<String, f32>,
    max_len: usize,
}

fn vocab() -> &'static Vocab {
    static V: once_cell::sync::Lazy<Vocab> = once_cell::sync::Lazy::new(|| {
        let mut scores = HashMap::new();
        let mut max_len = 1;
        for line in VOCAB.lines() {
            let mut it = line.split('\t');
            let (Some(piece), Some(score)) = (it.next(), it.next()) else { continue };
            if piece.starts_with('<') {
                continue; // <blk>, <sos/eos>, <unk>
            }
            if let Ok(score) = score.parse::<f32>() {
                max_len = max_len.max(piece.chars().count());
                scores.insert(piece.to_string(), score);
            }
        }
        Vocab { scores, max_len }
    });
    &V
}

/// Uppercases and keeps letters, digits-free words and apostrophes, as the model was trained on.
pub fn normalize_phrase(phrase: &str) -> Vec<String> {
    phrase
        .split_whitespace()
        .map(|w| {
            w.chars()
                .filter(|c| c.is_ascii_alphabetic() || *c == '\'')
                .collect::<String>()
                .to_ascii_uppercase()
        })
        .filter(|w| w.chars().any(|c| c.is_ascii_alphabetic()))
        .collect()
}

/// Splits words into model tokens the way SentencePiece's unigram model does: the segmentation
/// with the highest total log-probability (Viterbi). Returns None if a character can't be spelled.
pub fn tokenize(words: &[String]) -> Option<Vec<String>> {
    let v = vocab();
    let mut out = Vec::new();
    for word in words {
        let chars: Vec<char> = std::iter::once(WORD_START).chain(word.chars()).collect();
        let n = chars.len();
        let mut best: Vec<Option<(f32, usize)>> = vec![None; n + 1];
        best[0] = Some((0.0, 0));
        for end in 1..=n {
            for start in end.saturating_sub(v.max_len)..end {
                let Some((prev, _)) = best[start] else { continue };
                let piece: String = chars[start..end].iter().collect();
                if let Some(&s) = v.scores.get(&piece) {
                    let cand = prev + s;
                    if best[end].map_or(true, |(b, _)| cand > b) {
                        best[end] = Some((cand, start));
                    }
                }
            }
        }
        best[n]?;
        let mut pieces = Vec::new();
        let mut end = n;
        while end > 0 {
            let (_, start) = best[end]?;
            pieces.push(chars[start..end].iter().collect::<String>());
            end = start;
        }
        pieces.reverse();
        out.extend(pieces);
    }
    Some(out)
}

/// Spellings to also listen for, so brand-style words match how they're said.
fn spoken_variants(words: &[String]) -> Vec<Vec<String>> {
    let alias = |w: &str| -> Option<&'static str> {
        match w {
            "WISPR" => Some("WHISPER"),
            "BETTERWISPR" => Some("BETTER WHISPER"),
            "OK" => Some("OKAY"),
            _ => None,
        }
    };
    let mut variants = vec![words.to_vec()];
    let swapped: Vec<String> = words
        .iter()
        .flat_map(|w| alias(w).unwrap_or(w).split(' ').map(str::to_string).collect::<Vec<_>>())
        .collect();
    if swapped != words {
        variants.push(swapped);
    }
    variants
}

/// Fewer tokens than this triggers on everyday speech far too often.
pub const MIN_TOKENS: usize = 3;

/// Builds the keywords text the spotter reads: one tokenized spelling per line.
pub fn keywords_for(phrase: &str) -> Result<String> {
    let words = normalize_phrase(phrase);
    if words.is_empty() {
        return Err(anyhow!("Type a wake phrase using English letters."));
    }
    let mut lines = Vec::new();
    for variant in spoken_variants(&words) {
        let tokens = tokenize(&variant).ok_or_else(|| anyhow!("\"{phrase}\" can't be spelled for the wake word model."))?;
        if tokens.len() < MIN_TOKENS {
            return Err(anyhow!(
                "\"{phrase}\" is too short to use as a wake word. Try two words, like \"Hey {}\".",
                phrase.trim()
            ));
        }
        let line = tokens.join(" ");
        if !lines.contains(&line) {
            lines.push(line);
        }
    }
    Ok(lines.join("\n"))
}

/// Detection threshold and keyword boost for sensitivity 1 (strict) ..= 5 (eager).
pub fn tuning(sensitivity: u8) -> (f32, f32) {
    match sensitivity.clamp(1, 5) {
        1 => (0.35, 1.0),
        2 => (0.28, 1.3),
        3 => (0.20, 1.6),
        4 => (0.15, 1.8),
        _ => (0.10, 2.2),
    }
}

// ------------------------------------------------------------------ sherpa-onnx C API (v2.0.4)

#[repr(C)]
struct FeatureConfig {
    sample_rate: i32,
    feature_dim: i32,
}

#[repr(C)]
struct TransducerConfig {
    encoder: *const c_char,
    decoder: *const c_char,
    joiner: *const c_char,
}

#[repr(C)]
struct OnlineModelConfig {
    transducer: TransducerConfig,
    paraformer_encoder: *const c_char,
    paraformer_decoder: *const c_char,
    zipformer2_ctc_model: *const c_char,
    tokens: *const c_char,
    num_threads: i32,
    provider: *const c_char,
    debug: i32,
    model_type: *const c_char,
    modeling_unit: *const c_char,
    bpe_vocab: *const c_char,
    tokens_buf: *const c_char,
    tokens_buf_size: i32,
    nemo_ctc_model: *const c_char,
    t_one_ctc_model: *const c_char,
    kaldi_model_dir: *const c_char,
}

#[repr(C)]
struct KeywordSpotterConfig {
    feat_config: FeatureConfig,
    model_config: OnlineModelConfig,
    max_active_paths: i32,
    num_trailing_blanks: i32,
    keywords_score: c_float,
    keywords_threshold: c_float,
    keywords_file: *const c_char,
    keywords_buf: *const c_char,
    keywords_buf_size: i32,
}

#[repr(C)]
struct KeywordResult {
    keyword: *const c_char,
    // remaining fields (tokens, timestamps, json, ...) are not read
}

type Opaque = std::ffi::c_void;

struct Api {
    _lib: libloading::Library,
    create_spotter: unsafe extern "C" fn(*const KeywordSpotterConfig) -> *const Opaque,
    destroy_spotter: unsafe extern "C" fn(*const Opaque),
    create_stream: unsafe extern "C" fn(*const Opaque) -> *const Opaque,
    destroy_stream: unsafe extern "C" fn(*const Opaque),
    accept_waveform: unsafe extern "C" fn(*const Opaque, i32, *const c_float, i32),
    is_ready: unsafe extern "C" fn(*const Opaque, *const Opaque) -> i32,
    decode: unsafe extern "C" fn(*const Opaque, *const Opaque),
    reset: unsafe extern "C" fn(*const Opaque, *const Opaque),
    get_result: unsafe extern "C" fn(*const Opaque, *const Opaque) -> *const KeywordResult,
    destroy_result: unsafe extern "C" fn(*const KeywordResult),
}

#[cfg(target_os = "windows")]
const C_API_LIB: &str = "sherpa-onnx-c-api.dll";
#[cfg(target_os = "macos")]
const C_API_LIB: &str = "libsherpa-onnx-c-api.dylib";
#[cfg(all(not(target_os = "windows"), not(target_os = "macos")))]
const C_API_LIB: &str = "libsherpa-onnx-c-api.so";

impl Api {
    fn load(dir: &Path) -> Result<Self> {
        let path = dir.join(C_API_LIB);
        if !path.is_file() {
            return Err(anyhow!("speech runtime library not found at {}", path.display()));
        }
        // SAFETY: loading the bundled sherpa-onnx library; symbols are checked below.
        unsafe {
            #[cfg(target_os = "windows")]
            let lib: libloading::Library = {
                // Resolve onnxruntime.dll from the same folder, not the process directory.
                const LOAD_WITH_ALTERED_SEARCH_PATH: u32 = 0x0000_0008;
                libloading::os::windows::Library::load_with_flags(&path, LOAD_WITH_ALTERED_SEARCH_PATH)?.into()
            };
            #[cfg(not(target_os = "windows"))]
            let lib = libloading::Library::new(&path)?;
            macro_rules! sym {
                ($name:literal) => {
                    *lib.get(concat!($name, "\0").as_bytes()).with_context(|| format!("missing {}", $name))?
                };
            }
            Ok(Self {
                create_spotter: sym!("SherpaOnnxCreateKeywordSpotter"),
                destroy_spotter: sym!("SherpaOnnxDestroyKeywordSpotter"),
                create_stream: sym!("SherpaOnnxCreateKeywordStream"),
                destroy_stream: sym!("SherpaOnnxDestroyOnlineStream"),
                accept_waveform: sym!("SherpaOnnxOnlineStreamAcceptWaveform"),
                is_ready: sym!("SherpaOnnxIsKeywordStreamReady"),
                decode: sym!("SherpaOnnxDecodeKeywordStream"),
                reset: sym!("SherpaOnnxResetKeywordStream"),
                get_result: sym!("SherpaOnnxGetKeywordResult"),
                destroy_result: sym!("SherpaOnnxDestroyKeywordResult"),
                _lib: lib,
            })
        }
    }
}

/// Model files inside `runtimes/kws/`.
pub const MODEL_FILES: [&str; 4] = ["encoder.int8.onnx", "decoder.onnx", "joiner.int8.onnx", "tokens.txt"];

pub fn model_ready(model_dir: &Path) -> bool {
    MODEL_FILES.iter().all(|f| model_dir.join(f).is_file())
}

/// A loaded keyword spotter with one audio stream.
pub struct Spotter {
    api: Api,
    spotter: *const Opaque,
    stream: *const Opaque,
}

// The raw pointers are only used from the thread that owns the Spotter.
unsafe impl Send for Spotter {}

impl Spotter {
    pub fn new(runtime_dir: &Path, model_dir: &Path, phrase: &str, sensitivity: u8) -> Result<Self> {
        if !model_ready(model_dir) {
            return Err(anyhow!("wake word model not found in {}", model_dir.display()));
        }
        let keywords = CString::new(keywords_for(phrase)?)?;
        let api = Api::load(runtime_dir)?;
        let cstr = |p: PathBuf| CString::new(p.to_string_lossy().into_owned());
        let encoder = cstr(model_dir.join(MODEL_FILES[0]))?;
        let decoder = cstr(model_dir.join(MODEL_FILES[1]))?;
        let joiner = cstr(model_dir.join(MODEL_FILES[2]))?;
        let tokens = cstr(model_dir.join(MODEL_FILES[3]))?;
        let provider = CString::new("cpu")?;
        let (threshold, score) = tuning(sensitivity);
        let null = std::ptr::null();
        let config = KeywordSpotterConfig {
            feat_config: FeatureConfig { sample_rate: 16_000, feature_dim: 80 },
            model_config: OnlineModelConfig {
                transducer: TransducerConfig { encoder: encoder.as_ptr(), decoder: decoder.as_ptr(), joiner: joiner.as_ptr() },
                paraformer_encoder: null,
                paraformer_decoder: null,
                zipformer2_ctc_model: null,
                tokens: tokens.as_ptr(),
                num_threads: 1,
                provider: provider.as_ptr(),
                debug: 0,
                model_type: null,
                modeling_unit: null,
                bpe_vocab: null,
                tokens_buf: null,
                tokens_buf_size: 0,
                nemo_ctc_model: null,
                t_one_ctc_model: null,
                kaldi_model_dir: null,
            },
            max_active_paths: 4,
            num_trailing_blanks: 1,
            keywords_score: score,
            keywords_threshold: threshold,
            keywords_file: null,
            keywords_buf: keywords.as_ptr(),
            keywords_buf_size: keywords.as_bytes().len() as i32,
        };
        // SAFETY: config and its strings outlive the call; sherpa copies what it keeps.
        let spotter = unsafe { (api.create_spotter)(&config) };
        if spotter.is_null() {
            return Err(anyhow!("the wake word model failed to load"));
        }
        let stream = unsafe { (api.create_stream)(spotter) };
        if stream.is_null() {
            unsafe { (api.destroy_spotter)(spotter) };
            return Err(anyhow!("the wake word model failed to start"));
        }
        Ok(Self { api, spotter, stream })
    }

    /// Feeds mono samples at `sample_rate`; returns the keyword if one was just spoken.
    pub fn feed(&mut self, sample_rate: u32, samples: &[f32]) -> Option<String> {
        if samples.is_empty() {
            return None;
        }
        unsafe {
            (self.api.accept_waveform)(self.stream, sample_rate as i32, samples.as_ptr(), samples.len() as i32);
            let mut found = None;
            while (self.api.is_ready)(self.spotter, self.stream) == 1 {
                (self.api.decode)(self.spotter, self.stream);
                let r = (self.api.get_result)(self.spotter, self.stream);
                if !r.is_null() {
                    let kw = (*r).keyword;
                    if !kw.is_null() {
                        let text = CStr::from_ptr(kw).to_string_lossy().trim().to_string();
                        if !text.is_empty() {
                            found = Some(text);
                        }
                    }
                    (self.api.destroy_result)(r);
                }
                if found.is_some() {
                    (self.api.reset)(self.spotter, self.stream);
                    break;
                }
            }
            found
        }
    }

    /// Forgets buffered audio (after a dictation, so old speech can't trigger it).
    pub fn restart_stream(&mut self) {
        unsafe {
            let fresh = (self.api.create_stream)(self.spotter);
            if !fresh.is_null() {
                (self.api.destroy_stream)(self.stream);
                self.stream = fresh;
            }
        }
    }
}

impl Drop for Spotter {
    fn drop(&mut self) {
        unsafe {
            (self.api.destroy_stream)(self.stream);
            (self.api.destroy_spotter)(self.spotter);
        }
    }
}

// ------------------------------------------------------------------ background listener

pub struct WakeConfig {
    pub runtime_dir: PathBuf,
    pub model_dir: PathBuf,
    pub phrase: String,
    pub sensitivity: u8,
    pub device: Option<String>,
}

/// Background thread: microphone -> spotter -> `on_wake`. Paused while `is_busy` returns true.
pub struct WakeListener {
    stop: Arc<AtomicBool>,
    thread: Option<JoinHandle<()>>,
}

impl WakeListener {
    /// Loads the model and opens the microphone; returns once listening (or with the error).
    pub fn start<W, B>(cfg: WakeConfig, on_wake: W, is_busy: B) -> Result<Self>
    where
        W: Fn(String) + Send + 'static,
        B: Fn() -> bool + Send + 'static,
    {
        let stop = Arc::new(AtomicBool::new(false));
        let stop_thread = Arc::clone(&stop);
        let (ready_tx, ready_rx) = std::sync::mpsc::channel::<Result<()>>();
        let thread = std::thread::Builder::new()
            .name("betterwispr-wake-word".into())
            .spawn(move || {
                let mut spotter = match Spotter::new(&cfg.runtime_dir, &cfg.model_dir, &cfg.phrase, cfg.sensitivity) {
                    Ok(s) => s,
                    Err(e) => {
                        let _ = ready_tx.send(Err(e));
                        return;
                    }
                };
                let (tx, rx) = std::sync::mpsc::sync_channel::<Vec<f32>>(64);
                let (stream, rate) = match crate::audio::open_mono_stream(cfg.device.as_deref(), move |mono| {
                    let _ = tx.try_send(mono.to_vec());
                }) {
                    Ok(s) => s,
                    Err(e) => {
                        let _ = ready_tx.send(Err(e));
                        return;
                    }
                };
                let _ = ready_tx.send(Ok(()));

                let mut was_busy = false;
                let mut quiet_until = Instant::now();
                while !stop_thread.load(Ordering::Relaxed) {
                    let chunk = match rx.recv_timeout(Duration::from_millis(200)) {
                        Ok(c) => c,
                        Err(std::sync::mpsc::RecvTimeoutError::Timeout) => continue,
                        Err(_) => break,
                    };
                    if is_busy() {
                        was_busy = true;
                        continue;
                    }
                    if was_busy {
                        // Fresh start after a dictation, plus a moment before listening again.
                        was_busy = false;
                        spotter.restart_stream();
                        quiet_until = Instant::now() + Duration::from_millis(1200);
                    }
                    if let Some(word) = spotter.feed(rate, &chunk) {
                        if Instant::now() >= quiet_until {
                            quiet_until = Instant::now() + Duration::from_millis(1500);
                            on_wake(word);
                        }
                    }
                }
                drop(stream);
            })
            .map_err(|e| anyhow!("Failed to start the wake word thread: {e}"))?;

        match ready_rx.recv() {
            Ok(Ok(())) => Ok(Self { stop, thread: Some(thread) }),
            Ok(Err(e)) => {
                let _ = thread.join();
                Err(e)
            }
            Err(_) => Err(anyhow!("The wake word thread stopped unexpectedly")),
        }
    }

    pub fn stop(mut self) {
        self.stop.store(true, Ordering::Relaxed);
        if let Some(t) = self.thread.take() {
            let _ = t.join();
        }
    }
}

impl Drop for WakeListener {
    fn drop(&mut self) {
        self.stop.store(true, Ordering::Relaxed);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn toks(phrase: &str) -> String {
        tokenize(&normalize_phrase(phrase)).unwrap().join(" ")
    }

    #[test]
    fn tokenizes_like_sentencepiece() {
        // Expected values produced by the model's own SentencePiece model.
        let cases = [
            ("Hey Wispr", "▁HE Y ▁W IS P R"),
            ("hey whisper", "▁HE Y ▁W H IS PER"),
            ("Hey computer!", "▁HE Y ▁COMP U TER"),
            ("OK better", "▁O K ▁BETTER"),
            ("Alexa", "▁A LE X A"),
            ("hello world", "▁HE LL O ▁WORLD"),
            ("Hi Google", "▁HI ▁GO O G LE"),
            ("love and peace", "▁LOVE ▁AND ▁P E A CE"),
            ("wake up buddy", "▁WA KE ▁UP ▁BU D D Y"),
            ("start dictation", "▁START ▁DI C T ATION"),
            ("Hey Jarvis", "▁HE Y ▁JA R VI S"),
            ("light up", "▁ L IGHT ▁UP"),
            ("lovely child", "▁LOVE LY ▁CHI L D"),
            ("forever", "▁FOR E VER"),
            ("don't stop", "▁DON ' T ▁ST O P"),
            ("yo pixel", "▁ Y O ▁PI X EL"),
            ("Hey Zephyrine", "▁HE Y ▁ Z E PH Y RI NE"),
        ];
        for (input, expected) in cases {
            assert_eq!(toks(input), expected, "{input}");
        }
    }

    #[test]
    fn default_phrase_also_listens_for_whisper() {
        let kw = keywords_for("Hey Wispr").unwrap();
        assert_eq!(kw, "▁HE Y ▁W IS P R\n▁HE Y ▁W H IS PER");
    }

    #[test]
    fn rejects_short_or_empty_phrases() {
        assert!(keywords_for("go").is_err());
        assert!(keywords_for("123 !!").is_err());
        assert!(keywords_for("  ").is_err());
        assert!(keywords_for("Computer").is_ok());
    }

    #[test]
    fn config_layout_matches_c_header() {
        // sizeof / offsetof values from sherpa-onnx v2.0.4 c-api.h on x86-64.
        assert_eq!(std::mem::size_of::<KeywordSpotterConfig>(), 192);
        assert_eq!(std::mem::size_of::<OnlineModelConfig>(), 144);
        assert_eq!(std::mem::offset_of!(KeywordSpotterConfig, model_config), 8);
        assert_eq!(std::mem::offset_of!(KeywordSpotterConfig, max_active_paths), 152);
        assert_eq!(std::mem::offset_of!(KeywordSpotterConfig, keywords_file), 168);
        assert_eq!(std::mem::offset_of!(KeywordSpotterConfig, keywords_buf_size), 184);
        assert_eq!(std::mem::offset_of!(OnlineModelConfig, tokens), 48);
        assert_eq!(std::mem::offset_of!(OnlineModelConfig, num_threads), 56);
        assert_eq!(std::mem::offset_of!(OnlineModelConfig, provider), 64);
        assert_eq!(std::mem::offset_of!(OnlineModelConfig, nemo_ctc_model), 120);
        assert_eq!(std::mem::offset_of!(OnlineModelConfig, kaldi_model_dir), 136);
    }

    /// Runs the real model on a WAV file. Set BETTERWISPR_KWS_RUNTIME (folder with the C API
    /// library), BETTERWISPR_KWS_MODEL (folder with MODEL_FILES) and BETTERWISPR_KWS_WAV
    /// (16 kHz mono 16-bit), BETTERWISPR_KWS_PHRASE and BETTERWISPR_KWS_EXPECT ("" = no match).
    #[test]
    #[ignore]
    fn detects_phrase_in_wav() {
        let env = |k: &str| std::env::var(k).unwrap_or_default();
        let bytes = std::fs::read(env("BETTERWISPR_KWS_WAV")).unwrap();
        let data = bytes.windows(4).position(|w| w == b"data").expect("no data chunk") + 8;
        let samples: Vec<f32> = bytes[data..].chunks_exact(2).map(|b| i16::from_le_bytes([b[0], b[1]]) as f32 / 32768.0).collect();
        let mut s = Spotter::new(
            Path::new(&env("BETTERWISPR_KWS_RUNTIME")),
            Path::new(&env("BETTERWISPR_KWS_MODEL")),
            &env("BETTERWISPR_KWS_PHRASE"),
            env("BETTERWISPR_KWS_SENS").parse().unwrap_or(3),
        )
        .unwrap();
        let mut hits = Vec::new();
        let lead = vec![0.0f32; 8000];
        for chunk in lead.chunks(1600).chain(samples.chunks(1600)).chain(std::iter::once(&[0.0f32; 16000][..])) {
            if let Some(k) = s.feed(16_000, chunk) {
                hits.push(k);
            }
        }
        let expect = env("BETTERWISPR_KWS_EXPECT");
        if expect.is_empty() {
            assert!(hits.is_empty(), "unexpected {hits:?}");
        } else {
            assert!(hits.iter().any(|h| h == &expect), "got {hits:?}");
        }
    }
}
