pub mod audio;
pub mod cleanup;
pub mod injector;
pub mod meeting;
pub mod storage;
pub mod transcribe;

use audio::{AudioCaptureHandle, AudioDeviceInfo};
use chrono::Utc;
use cleanup::{count_words, run_cleanup, CleanupMode, CleanupResult, VocabularyEntry};
use directories::ProjectDirs;
use injector::{
    copy_to_clipboard, inject_text, resolve_foreground_context, suppress_alt_menu_activation,
    AppStyleRule, AppToneStyle, ForegroundContext, InjectionOutcome,
};
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::sync::{
    atomic::{AtomicBool, Ordering},
    Arc, Mutex,
};
use meeting::{summarize_meeting_local, MeetingCaptureHandle, MeetingStatusEvent};
use storage::{
    AppSettings, InsightsSummary, MeetingNoteRecord, MeetingSegment, OverlayStyle,
    ShortcutTriggerMode, Storage, TranscriptRecord,
};
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{
    AppHandle, Emitter, LogicalSize, Manager, PhysicalPosition, State, WindowEvent, Wry,
};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};
use transcribe::{
    delete_model_files, download_model_file, find_runtime, list_model_catalog, runtime_kind_for,
    ByokHttpEngine, ModelDescriptor, ParakeetEngine,
    TranscriptionEngine, WhisperEngine,
};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DictationStatusPayload {
    pub phase: String, // "idle" | "listening" | "transcribing" | "pasted" | "copied" | "error"
    pub partial_text: String,
    pub message: Option<String>,
    pub app_exe: Option<String>,
    pub style: Option<AppToneStyle>,
}

pub struct AppState {
    pub storage: Arc<Storage>,
    pub models_dir: PathBuf,
    /// `<install dir>/runtimes`, holding the bundled sherpa-onnx and whisper.cpp runners.
    pub runtimes_dir: std::sync::OnceLock<PathBuf>,
    pub recorder: Mutex<Option<AudioCaptureHandle>>,
    pub meeting_recorder: Mutex<Option<MeetingCaptureHandle>>,
    pub mic_test: Mutex<Option<AudioCaptureHandle>>,
    pub active_context: Mutex<Option<ForegroundContext>>,
    pub shortcuts_paused: AtomicBool,
    pub is_listening: AtomicBool,
}

impl AppState {
    fn new() -> Self {
        let proj_dirs = ProjectDirs::from("com", "betterwispr", "BetterWispr")
            .expect("Unable to determine Windows AppData directory");
        let data_dir = proj_dirs.data_local_dir().to_path_buf();
        let db_path = data_dir.join("betterwispr.db");
        let models_dir = data_dir.join("models");
        let _ = std::fs::create_dir_all(&models_dir);

        let storage = Storage::open(&db_path).expect("Failed to open local SQLite storage");

        Self {
            storage: Arc::new(storage),
            models_dir,
            runtimes_dir: std::sync::OnceLock::new(),
            recorder: Mutex::new(None),
            meeting_recorder: Mutex::new(None),
            mic_test: Mutex::new(None),
            active_context: Mutex::new(None),
            shortcuts_paused: AtomicBool::new(false),
            is_listening: AtomicBool::new(false),
        }
    }
}

/// Holds the tray "Pause Shortcuts" item so its label can follow the paused state.
pub struct TrayHandles {
    pub pause_item: Mutex<Option<MenuItem<Wry>>>,
}

/// Logical window size for each overlay style. The window is a little larger than the visible
/// pill so the shadow and expand animation are never clipped.
fn overlay_window_size(style: OverlayStyle) -> (f64, f64) {
    match style {
        OverlayStyle::Capsule => (260.0, 56.0),
        OverlayStyle::Notch => (400.0, 84.0),
    }
}

/// Sizes and positions the overlay on the monitor that currently contains the mouse cursor
/// (falling back to the overlay's current / primary monitor):
/// - Capsule: bottom-center of the monitor's work area (above the taskbar)
/// - Notch: flush against the top edge, horizontally centered
fn position_overlay(app: &AppHandle, style: OverlayStyle) {
    let Some(overlay) = app.get_webview_window("capsule") else {
        return;
    };

    let monitor = app
        .cursor_position()
        .ok()
        .and_then(|p| app.monitor_from_point(p.x, p.y).ok().flatten())
        .or_else(|| overlay.current_monitor().ok().flatten())
        .or_else(|| app.primary_monitor().ok().flatten());
    let Some(monitor) = monitor else {
        return;
    };

    let (w, h) = overlay_window_size(style);
    let _ = overlay.set_size(LogicalSize::new(w, h));

    let scale = monitor.scale_factor();
    let phys_w = (w * scale).round() as i32;
    let phys_h = (h * scale).round() as i32;
    let area = monitor.work_area();
    let mon_pos = monitor.position();
    let mon_size = monitor.size();

    let (x, y) = match style {
        OverlayStyle::Capsule => {
            let margin_bottom = (28.0 * scale) as i32;
            (
                area.position.x + (area.size.width as i32 - phys_w) / 2,
                area.position.y + area.size.height as i32 - phys_h - margin_bottom,
            )
        }
        OverlayStyle::Notch => (mon_pos.x + (mon_size.width as i32 - phys_w) / 2, mon_pos.y),
    };
    let _ = overlay.set_position(PhysicalPosition::new(x, y));
}

fn show_capsule_no_focus(app: &AppHandle, style: OverlayStyle) {
    position_overlay(app, style);
    if let Some(capsule) = app.get_webview_window("capsule") {
        let _ = capsule.set_focusable(false);
        let _ = capsule.set_always_on_top(true);
        let _ = capsule.show();
    }
}

/// Registers / removes BetterWispr from Windows startup (HKCU Run key via the autostart plugin).
fn apply_launch_at_login(app: &AppHandle, enabled: bool) {
    use tauri_plugin_autostart::ManagerExt;
    let launcher = app.autolaunch();
    let res = if enabled {
        launcher.enable()
    } else {
        launcher.disable()
    };
    if let Err(err) = res {
        log::warn!("Failed to update launch-at-login: {err}");
    }
}

fn set_shortcuts_paused_internal(app: &AppHandle, paused: bool) {
    let state = app.state::<AppState>();
    state.shortcuts_paused.store(paused, Ordering::SeqCst);
    if let Some(handles) = app.try_state::<TrayHandles>() {
        if let Ok(guard) = handles.pause_item.lock() {
            if let Some(item) = guard.as_ref() {
                let _ = item.set_text(if paused {
                    "Resume Shortcuts"
                } else {
                    "Pause Shortcuts"
                });
            }
        }
    }
    let _ = app.emit("dictation://shortcuts-paused", paused);
}

fn hide_capsule_delayed(app: AppHandle, delay_ms: u64) {
    tauri::async_runtime::spawn(async move {
        tokio::time::sleep(std::time::Duration::from_millis(delay_ms)).await;
        // A new dictation may have started while we were waiting; keep the overlay visible.
        if app.state::<AppState>().is_listening.load(Ordering::SeqCst) {
            return;
        }
        if let Some(capsule) = app.get_webview_window("capsule") {
            let _ = capsule.hide();
        }
    });
}

fn locate_runtime(state: &AppState, model_id: &str) -> Option<PathBuf> {
    find_runtime(
        runtime_kind_for(model_id),
        state.runtimes_dir.get().map(|p| p.as_path()),
        &state.models_dir,
    )
}

/// Picks the transcription engine for the current settings (BYOK, Parakeet or Whisper).
fn build_engine(state: &AppState, settings: &AppSettings) -> Box<dyn TranscriptionEngine> {
    if settings.byok.enabled {
        return Box::new(ByokHttpEngine::new(settings.byok.clone()));
    }
    let id = settings.active_model_id.as_str();
    let runner = locate_runtime(state, id);
    match id {
        "parakeet-tdt-v3" => Box::new(ParakeetEngine::new(
            state.models_dir.join("parakeet-tdt-v3"),
            runner,
        )),
        "whisper-small-en" => Box::new(WhisperEngine::new(
            id,
            state.models_dir.join("whisper-small-en.bin"),
            runner,
        )),
        _ => Box::new(WhisperEngine::new(
            "whisper-large-v3-turbo",
            state.models_dir.join("whisper-large-v3-turbo.bin"),
            runner,
        )),
    }
}

fn catalog_with_runtimes(state: &AppState) -> Vec<ModelDescriptor> {
    let mut catalog = list_model_catalog(&state.models_dir);
    for m in &mut catalog {
        m.runtime_ready = locate_runtime(state, &m.id).is_some();
    }
    catalog
}

fn emit_status(app: &AppHandle, payload: DictationStatusPayload) {
    let _ = app.emit("dictation://status", payload);
}

fn begin_capture(app: &AppHandle, state: &AppState) -> Result<(), String> {
    if state.is_listening.swap(true, Ordering::SeqCst) {
        return Ok(());
    }

    let settings = state
        .storage
        .get_settings()
        .unwrap_or_else(|_| AppSettings::default());
    let rules = state.storage.list_app_styles().unwrap_or_default();
    let fg_ctx = resolve_foreground_context(&rules);
    if let Ok(mut guard) = state.active_context.lock() {
        *guard = Some(fg_ctx.clone());
    }

    // Must run while the hotkey's Alt is still held down (see injector docs).
    suppress_alt_menu_activation();
    show_capsule_no_focus(app, settings.overlay_style);
    emit_status(
        app,
        DictationStatusPayload {
            phase: "listening".into(),
            partial_text: String::new(),
            message: None,
            app_exe: Some(fg_ctx.exe_name.clone()),
            style: Some(fg_ctx.style),
        },
    );

    let app_for_rms = app.clone();
    let device = if settings.input_device == "default" {
        None
    } else {
        Some(settings.input_device)
    };

    match AudioCaptureHandle::start(device, move |rms_payload| {
        let _ = app_for_rms.emit("dictation://rms", rms_payload);
    }) {
        Ok(handle) => {
            if let Ok(mut rec_guard) = state.recorder.lock() {
                *rec_guard = Some(handle);
            }
            Ok(())
        }
        Err(err) => {
            state.is_listening.store(false, Ordering::SeqCst);
            let msg = format!("Microphone error: {err}");
            emit_status(
                app,
                DictationStatusPayload {
                    phase: "error".into(),
                    partial_text: String::new(),
                    message: Some(msg.clone()),
                    app_exe: None,
                    style: None,
                },
            );
            hide_capsule_delayed(app.clone(), 2200);
            Err(msg)
        }
    }
}

fn finish_capture_and_transcribe(app: AppHandle) {
    tauri::async_runtime::spawn(async move {
        let state = app.state::<AppState>();
        if !state.is_listening.swap(false, Ordering::SeqCst) {
            return;
        }

        let handle = state
            .recorder
            .lock()
            .ok()
            .and_then(|mut guard| guard.take());

        let fg_ctx = state
            .active_context
            .lock()
            .ok()
            .and_then(|mut guard| guard.take())
            .unwrap_or(ForegroundContext {
                exe_name: "unknown.exe".into(),
                style: AppToneStyle::Work,
            });

        emit_status(
            &app,
            DictationStatusPayload {
                phase: "transcribing".into(),
                partial_text: String::new(),
                message: None,
                app_exe: Some(fg_ctx.exe_name.clone()),
                style: Some(fg_ctx.style),
            },
        );

        let captured = match handle {
            Some(h) => match h.stop() {
                Ok(c) => c,
                Err(err) => {
                    emit_status(
                        &app,
                        DictationStatusPayload {
                            phase: "error".into(),
                            partial_text: String::new(),
                            message: Some(format!("Audio stop error: {err}")),
                            app_exe: None,
                            style: None,
                        },
                    );
                    hide_capsule_delayed(app.clone(), 2000);
                    return;
                }
            },
            None => {
                hide_capsule_delayed(app.clone(), 250);
                return;
            }
        };

        // Ignore ultra-short accidental taps (< 180ms)
        if captured.duration_ms < 180 || captured.samples_16k.len() < 1600 {
            emit_status(
                &app,
                DictationStatusPayload {
                    phase: "idle".into(),
                    partial_text: String::new(),
                    message: None,
                    app_exe: None,
                    style: None,
                },
            );
            hide_capsule_delayed(app.clone(), 150);
            return;
        }

        let settings = state
            .storage
            .get_settings()
            .unwrap_or_else(|_| AppSettings::default());
        let vocab = state.storage.list_vocabulary().unwrap_or_default();

        // Dispatch to active local engine or BYOK fallback
        let engine = build_engine(&state, &settings);

        let raw_output = match engine
            .transcribe(&captured.samples_16k, &settings.language)
            .await
        {
            Ok(out) => out,
            Err(err) => {
                emit_status(
                    &app,
                    DictationStatusPayload {
                        phase: "error".into(),
                        partial_text: String::new(),
                        message: Some(err.to_string()),
                        app_exe: None,
                        style: None,
                    },
                );
                hide_capsule_delayed(app.clone(), 3000);
                return;
            }
        };

        if raw_output.text.trim().is_empty() {
            emit_status(
                &app,
                DictationStatusPayload {
                    phase: "idle".into(),
                    partial_text: String::new(),
                    message: None,
                    app_exe: None,
                    style: None,
                },
            );
            hide_capsule_delayed(app.clone(), 200);
            return;
        }

        let cleanup_res = run_cleanup(
            &raw_output.text,
            settings.cleanup_mode,
            fg_ctx.style,
            &vocab,
            &settings.ollama_url,
            &settings.ollama_model,
        )
        .await;

        let word_count = count_words(&cleanup_res.cleaned_text);
        let minutes = (captured.duration_ms as f64 / 60_000.0).max(0.01);
        let wpm = ((word_count as f64 / minutes).round() as u32).clamp(1, 400);

        let record = TranscriptRecord {
            id: uuid::Uuid::new_v4().to_string(),
            created_at: Utc::now().to_rfc3339(),
            raw_text: cleanup_res.raw_text.clone(),
            cleaned_text: cleanup_res.cleaned_text.clone(),
            app_exe: fg_ctx.exe_name.clone(),
            style: fg_ctx.style,
            model_id: raw_output.engine_used,
            cleanup_mode: settings.cleanup_mode,
            duration_ms: captured.duration_ms,
            word_count,
            words_cleaned: cleanup_res.words_removed,
            wpm,
        };

        let _ = state.storage.insert_transcript(&record);
        let _ = app.emit("dictation://transcript-saved", &record);

        let injection_text = cleanup_res.cleaned_text.clone();
        let restore_cb = settings.restore_clipboard;
        let outcome = tokio::task::spawn_blocking(move || inject_text(&injection_text, restore_cb))
            .await
            .unwrap_or(InjectionOutcome::CopiedFallback {
                reason: "Paste task interrupted".into(),
            });

        match outcome {
            InjectionOutcome::Pasted => {
                emit_status(
                    &app,
                    DictationStatusPayload {
                        phase: "pasted".into(),
                        partial_text: cleanup_res.cleaned_text,
                        message: None,
                        app_exe: Some(fg_ctx.exe_name),
                        style: Some(fg_ctx.style),
                    },
                );
                hide_capsule_delayed(app.clone(), 900);
            }
            InjectionOutcome::CopiedFallback { reason } => {
                let _ = app.emit("dictation://copied-fallback", &reason);
                emit_status(
                    &app,
                    DictationStatusPayload {
                        phase: "copied".into(),
                        partial_text: cleanup_res.cleaned_text,
                        message: Some(reason),
                        app_exe: Some(fg_ctx.exe_name),
                        style: Some(fg_ctx.style),
                    },
                );
                hide_capsule_delayed(app.clone(), 2200);
            }
        }
    });
}

fn register_shortcut(app: &AppHandle, shortcut_str: &str) -> Result<(), String> {
    let gs = app.global_shortcut();
    let _ = gs.unregister_all();

    gs.on_shortcut(shortcut_str, |app_handle, _shortcut, event| {
        let state = app_handle.state::<AppState>();
        if state.shortcuts_paused.load(Ordering::SeqCst) {
            return;
        }

        let settings = state
            .storage
            .get_settings()
            .unwrap_or_else(|_| AppSettings::default());

        match settings.trigger_mode {
            ShortcutTriggerMode::HoldToTalk => match event.state() {
                ShortcutState::Pressed => {
                    let _ = begin_capture(app_handle, &state);
                }
                ShortcutState::Released => {
                    finish_capture_and_transcribe(app_handle.clone());
                }
            },
            ShortcutTriggerMode::PressToToggle => {
                if event.state() == ShortcutState::Pressed {
                    if state.is_listening.load(Ordering::SeqCst) {
                        finish_capture_and_transcribe(app_handle.clone());
                    } else {
                        let _ = begin_capture(app_handle, &state);
                    }
                }
            }
        }
    })
    .map_err(|e| format!("Failed to register global shortcut '{shortcut_str}': {e}"))?;

    Ok(())
}

// ---------- Tauri IPC Commands ----------

#[tauri::command]
fn get_settings(state: State<'_, AppState>) -> Result<AppSettings, String> {
    state.storage.get_settings().map_err(|e| e.to_string())
}

#[tauri::command]
fn update_settings(
    app: AppHandle,
    state: State<'_, AppState>,
    settings: AppSettings,
) -> Result<AppSettings, String> {
    let settings = settings.sanitized();
    let prev = state
        .storage
        .get_settings()
        .unwrap_or_else(|_| AppSettings::default());
    state
        .storage
        .save_settings(&settings)
        .map_err(|e| e.to_string())?;

    if prev.shortcut != settings.shortcut {
        if let Err(err) = register_shortcut(&app, &settings.shortcut) {
            // Keep the previous, working shortcut instead of leaving the user with none.
            let _ = register_shortcut(&app, &prev.shortcut);
            let _ = state.storage.save_settings(&prev);
            return Err(err);
        }
    }

    if prev.launch_at_login != settings.launch_at_login {
        apply_launch_at_login(&app, settings.launch_at_login);
    }

    let _ = app.emit("settings://updated", &settings);
    Ok(settings)
}

#[tauri::command]
fn list_history(
    state: State<'_, AppState>,
    query: Option<String>,
    limit: Option<usize>,
) -> Result<Vec<TranscriptRecord>, String> {
    state
        .storage
        .list_transcripts(query.as_deref(), limit.unwrap_or(100))
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn delete_history_item(state: State<'_, AppState>, id: String) -> Result<(), String> {
    state
        .storage
        .delete_transcript(&id)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn copy_text(text: String) -> Result<(), String> {
    copy_to_clipboard(&text).map_err(|e| e.to_string())
}

#[tauri::command]
fn list_vocabulary(state: State<'_, AppState>) -> Result<Vec<VocabularyEntry>, String> {
    state.storage.list_vocabulary().map_err(|e| e.to_string())
}

#[tauri::command]
fn upsert_vocabulary(
    state: State<'_, AppState>,
    entry: VocabularyEntry,
) -> Result<Vec<VocabularyEntry>, String> {
    let mut item = entry;
    if item.id.trim().is_empty() {
        item.id = uuid::Uuid::new_v4().to_string();
    }
    state
        .storage
        .upsert_vocabulary(&item)
        .map_err(|e| e.to_string())?;
    state.storage.list_vocabulary().map_err(|e| e.to_string())
}

#[tauri::command]
fn delete_vocabulary(
    state: State<'_, AppState>,
    id: String,
) -> Result<Vec<VocabularyEntry>, String> {
    state
        .storage
        .delete_vocabulary(&id)
        .map_err(|e| e.to_string())?;
    state.storage.list_vocabulary().map_err(|e| e.to_string())
}

#[tauri::command]
fn list_app_styles(state: State<'_, AppState>) -> Result<Vec<AppStyleRule>, String> {
    state.storage.list_app_styles().map_err(|e| e.to_string())
}

#[tauri::command]
fn upsert_app_style(
    state: State<'_, AppState>,
    rule: AppStyleRule,
) -> Result<Vec<AppStyleRule>, String> {
    state
        .storage
        .upsert_app_style(&rule)
        .map_err(|e| e.to_string())?;
    state.storage.list_app_styles().map_err(|e| e.to_string())
}

#[tauri::command]
fn delete_app_style(
    state: State<'_, AppState>,
    app_exe: String,
) -> Result<Vec<AppStyleRule>, String> {
    state
        .storage
        .delete_app_style(&app_exe)
        .map_err(|e| e.to_string())?;
    state.storage.list_app_styles().map_err(|e| e.to_string())
}

#[tauri::command]
fn get_insights(state: State<'_, AppState>) -> Result<InsightsSummary, String> {
    state.storage.compute_insights().map_err(|e| e.to_string())
}

#[tauri::command]
fn list_models(state: State<'_, AppState>) -> Vec<ModelDescriptor> {
    catalog_with_runtimes(&state)
}

#[tauri::command]
async fn download_model(
    app: AppHandle,
    state: State<'_, AppState>,
    model_id: String,
) -> Result<ModelDescriptor, String> {
    let catalog = list_model_catalog(&state.models_dir);
    let descriptor = catalog
        .into_iter()
        .find(|m| m.id == model_id)
        .ok_or_else(|| format!("Unknown model id: {model_id}"))?;

    let app_emit = app.clone();
    download_model_file(&state.models_dir, &descriptor, move |ev| {
        let _ = app_emit.emit("models://download-progress", ev);
    })
    .await
    .map_err(|e| e.to_string())?;

    let updated = catalog_with_runtimes(&state)
        .into_iter()
        .find(|m| m.id == model_id)
        .ok_or_else(|| "Model missing after download".to_string())?;

    Ok(updated)
}

#[tauri::command]
fn delete_model(state: State<'_, AppState>, model_id: String) -> Result<Vec<ModelDescriptor>, String> {
    let catalog = list_model_catalog(&state.models_dir);
    if let Some(item) = catalog.into_iter().find(|m| m.id == model_id) {
        delete_model_files(&state.models_dir, &item);
    }
    Ok(catalog_with_runtimes(&state))
}

#[tauri::command]
fn list_input_devices() -> Vec<AudioDeviceInfo> {
    audio::list_input_devices()
}

#[tauri::command]
fn start_manual_recording(app: AppHandle, state: State<'_, AppState>) -> Result<(), String> {
    begin_capture(&app, &state)
}

#[tauri::command]
fn stop_manual_recording(app: AppHandle) -> Result<(), String> {
    finish_capture_and_transcribe(app);
    Ok(())
}

#[tauri::command]
async fn test_cleanup(
    state: State<'_, AppState>,
    raw_text: String,
    mode: CleanupMode,
    style: AppToneStyle,
) -> Result<CleanupResult, String> {
    let settings = state
        .storage
        .get_settings()
        .unwrap_or_else(|_| AppSettings::default());
    let vocab = state.storage.list_vocabulary().unwrap_or_default();
    Ok(run_cleanup(
        &raw_text,
        mode,
        style,
        &vocab,
        &settings.ollama_url,
        &settings.ollama_model,
    )
    .await)
}

#[tauri::command]
fn list_meeting_notes(state: State<'_, AppState>) -> Result<Vec<MeetingNoteRecord>, String> {
    state
        .storage
        .list_meeting_notes()
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn save_meeting_note(
    state: State<'_, AppState>,
    note: MeetingNoteRecord,
) -> Result<Vec<MeetingNoteRecord>, String> {
    state
        .storage
        .save_meeting_note(&note)
        .map_err(|e| e.to_string())?;
    state
        .storage
        .list_meeting_notes()
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn start_meeting_recording(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<MeetingStatusEvent, String> {
    let settings = state
        .storage
        .get_settings()
        .unwrap_or_else(|_| AppSettings::default());
    let device = if settings.input_device == "default" {
        None
    } else {
        Some(settings.input_device)
    };

    let app_tick = app.clone();
    let handle = MeetingCaptureHandle::start(device, move |ev| {
        let _ = app_tick.emit("meeting://status", ev);
    })
    .map_err(|e| e.to_string())?;

    let status = MeetingStatusEvent {
        recording: true,
        elapsed_ms: 0,
        loopback_available: handle.loopback_available,
    };

    if let Ok(mut guard) = state.meeting_recorder.lock() {
        *guard = Some(handle);
    }

    let _ = app.emit("meeting://status", &status);
    Ok(status)
}

#[tauri::command]
async fn stop_meeting_recording(
    app: AppHandle,
    state: State<'_, AppState>,
    title: Option<String>,
) -> Result<MeetingNoteRecord, String> {
    let handle = state
        .meeting_recorder
        .lock()
        .ok()
        .and_then(|mut guard| guard.take())
        .ok_or_else(|| "No active meeting recording".to_string())?;

    let captured = tokio::task::spawn_blocking(move || handle.stop())
        .await
        .map_err(|e| e.to_string())?
        .map_err(|e| e.to_string())?;

    let _ = app.emit(
        "meeting://status",
        MeetingStatusEvent {
            recording: false,
            elapsed_ms: captured.duration_ms,
            loopback_available: !captured.loopback_16k.is_empty(),
        },
    );

    let settings = state
        .storage
        .get_settings()
        .unwrap_or_else(|_| AppSettings::default());
    let vocab = state.storage.list_vocabulary().unwrap_or_default();

    let engine = build_engine(&state, &settings);

    let mut segments = Vec::new();
    if !captured.mic_16k.is_empty() {
        if let Ok(out) = engine.transcribe(&captured.mic_16k, &settings.language).await {
            if !out.text.trim().is_empty() {
                let cleaned = run_cleanup(
                    &out.text,
                    CleanupMode::Light,
                    AppToneStyle::Work,
                    &vocab,
                    &settings.ollama_url,
                    &settings.ollama_model,
                )
                .await;
                segments.push(MeetingSegment {
                    speaker: "Me".into(),
                    timestamp: "00:00".into(),
                    text: cleaned.cleaned_text,
                });
            }
        }
    }
    if !captured.loopback_16k.is_empty() {
        if let Ok(out) = engine
            .transcribe(&captured.loopback_16k, &settings.language)
            .await
        {
            if !out.text.trim().is_empty() {
                let cleaned = run_cleanup(
                    &out.text,
                    CleanupMode::Light,
                    AppToneStyle::Work,
                    &vocab,
                    &settings.ollama_url,
                    &settings.ollama_model,
                )
                .await;
                segments.push(MeetingSegment {
                    speaker: "Them".into(),
                    timestamp: "00:00".into(),
                    text: cleaned.cleaned_text,
                });
            }
        }
    }

    let note_title = title
        .filter(|t| !t.trim().is_empty())
        .unwrap_or_else(|| format!("Meeting {}", Utc::now().format("%b %d, %H:%M")));

    let summary = summarize_meeting_local(
        &note_title,
        &segments,
        &settings.ollama_url,
        &settings.ollama_model,
    )
    .await;

    let note = MeetingNoteRecord {
        id: uuid::Uuid::new_v4().to_string(),
        created_at: Utc::now().to_rfc3339(),
        title: note_title,
        duration_ms: captured.duration_ms,
        segments,
        summary,
    };

    state
        .storage
        .save_meeting_note(&note)
        .map_err(|e| e.to_string())?;
    Ok(note)
}

#[tauri::command]
fn set_shortcuts_paused(app: AppHandle, paused: bool) -> bool {
    set_shortcuts_paused_internal(&app, paused);
    paused
}

/// Starts a real microphone level test (used by onboarding) that emits `mictest://rms`.
#[tauri::command]
fn start_mic_test(
    app: AppHandle,
    state: State<'_, AppState>,
    device: Option<String>,
) -> Result<(), String> {
    if let Ok(mut guard) = state.mic_test.lock() {
        if let Some(prev) = guard.take() {
            let _ = prev.stop();
        }
        let device = device.filter(|d| !d.is_empty() && d != "default");
        let emitter = app.clone();
        let handle = AudioCaptureHandle::start(device, move |payload| {
            let _ = emitter.emit("mictest://rms", payload);
        })
        .map_err(|e| format!("Microphone error: {e}"))?;
        *guard = Some(handle);
    }
    Ok(())
}

#[tauri::command]
fn stop_mic_test(state: State<'_, AppState>) {
    let handle = state.mic_test.lock().ok().and_then(|mut g| g.take());
    if let Some(h) = handle {
        let _ = h.stop();
    }
}

/// Briefly shows the overlay in its current style so users can preview Capsule vs Notch.
#[tauri::command]
fn preview_overlay(app: AppHandle, state: State<'_, AppState>) {
    if state.is_listening.load(Ordering::SeqCst) {
        return;
    }
    let settings = state
        .storage
        .get_settings()
        .unwrap_or_else(|_| AppSettings::default());
    show_capsule_no_focus(&app, settings.overlay_style);
    emit_status(
        &app,
        DictationStatusPayload {
            phase: "idle".into(),
            partial_text: String::new(),
            message: None,
            app_exe: None,
            style: None,
        },
    );
    hide_capsule_delayed(app, 2400);
}

#[tauri::command]
fn get_shortcuts_paused(state: State<'_, AppState>) -> bool {
    state.shortcuts_paused.load(Ordering::SeqCst)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    env_logger::init();

    tauri::Builder::default()
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec!["--autostart"]),
        ))
        .manage(AppState::new())
        .manage(TrayHandles {
            pause_item: Mutex::new(None),
        })
        .on_window_event(|window, event| {
            // Closing the dashboard hides it to the tray instead of destroying it; otherwise
            // "Open Dashboard" in the tray silently stops working.
            if window.label() == "main" {
                if let WindowEvent::CloseRequested { api, .. } = event {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
        })
        .setup(|app| {
            let handle = app.handle();
            let state = app.state::<AppState>();
            if let Ok(res) = app.path().resource_dir() {
                let _ = state.runtimes_dir.set(res.join("runtimes"));
            }
            let settings = state
                .storage
                .get_settings()
                .unwrap_or_else(|_| AppSettings::default());

            // Overlay must never take focus, or Ctrl+V would paste into it
            if let Some(overlay) = app.get_webview_window("capsule") {
                let _ = overlay.set_focusable(false);
            }
            position_overlay(handle, settings.overlay_style);

            // Started by Windows at login, or configured to start minimized: stay in the tray
            let autostarted = std::env::args().any(|a| a == "--autostart");
            if (settings.launch_minimized || autostarted) && settings.onboarding_completed {
                if let Some(main_win) = app.get_webview_window("main") {
                    let _ = main_win.hide();
                }
            }

            // Register global shortcut (default: Alt+Space)
            if let Err(err) = register_shortcut(handle, &settings.shortcut) {
                log::warn!("{err}");
            }

            // Build system tray menu: Open Dashboard, Pause Shortcuts, Quit
            let open_item =
                MenuItem::with_id(app, "open_dashboard", "Open Dashboard", true, None::<&str>)?;
            let pause_item =
                MenuItem::with_id(app, "pause_shortcuts", "Pause Shortcuts", true, None::<&str>)?;
            let quit_item = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&open_item, &pause_item, &quit_item])?;
            if let Ok(mut guard) = app.state::<TrayHandles>().pause_item.lock() {
                *guard = Some(pause_item.clone());
            }

            let mut tray_builder = TrayIconBuilder::new()
                .menu(&menu)
                .tooltip(format!(
                    "BetterWispr - Hold {} to dictate",
                    settings.shortcut.replace('+', " + ")
                ))
                .on_menu_event(|app_handle, event| match event.id.as_ref() {
                    "open_dashboard" => {
                        if let Some(win) = app_handle.get_webview_window("main") {
                            let _ = win.show();
                            let _ = win.unminimize();
                            let _ = win.set_focus();
                        }
                    }
                    "pause_shortcuts" => {
                        let now_paused = !app_handle
                            .state::<AppState>()
                            .shortcuts_paused
                            .load(Ordering::SeqCst);
                        set_shortcuts_paused_internal(app_handle, now_paused);
                    }
                    "quit" => {
                        app_handle.exit(0);
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        let app_handle = tray.app_handle();
                        if let Some(win) = app_handle.get_webview_window("main") {
                            let _ = win.show();
                            let _ = win.unminimize();
                            let _ = win.set_focus();
                        }
                    }
                });

            if let Some(icon) = app.default_window_icon() {
                tray_builder = tray_builder.icon(icon.clone());
            }
            let _ = tray_builder.build(app)?;

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_settings,
            update_settings,
            list_history,
            delete_history_item,
            copy_text,
            list_vocabulary,
            upsert_vocabulary,
            delete_vocabulary,
            list_app_styles,
            upsert_app_style,
            delete_app_style,
            get_insights,
            list_models,
            download_model,
            delete_model,
            list_input_devices,
            start_manual_recording,
            stop_manual_recording,
            test_cleanup,
            list_meeting_notes,
            save_meeting_note,
            start_meeting_recording,
            stop_meeting_recording,
            set_shortcuts_paused,
            get_shortcuts_paused,
            preview_overlay,
            start_mic_test,
            stop_mic_test,
        ])
        .run(tauri::generate_context!())
        .expect("error while running BetterWispr for Windows");
}
