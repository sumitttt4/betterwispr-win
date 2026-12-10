# BetterWispr for Windows

Free, open-source (Apache 2.0), zero-account offline voice dictation for Windows. Hold `Alt + Space` in any app, speak naturally, and release to paste clean, app-styled text, with zero audio leaving your PC.

## Monorepo Structure

```text
betterwispr-win/
├── apps/
│   ├── desktop/            # Tauri v2 + Rust + React 19 + TypeScript + Tailwind CSS v4
│   │   ├── src/            # Floating capsule, dashboard, onboarding UI
│   │   └── src-tauri/      # Rust engine (hotkeys, cpal, transcription, cleanup, Win32, SQLite)
│   └── web/                # Next.js (App Router) + Tailwind CSS + Framer Motion landing page
├── .github/workflows/      # Automated Windows .exe / .msi release builds
├── LICENSE                 # Apache 2.0
└── README.md
```

## Core Architecture

- **App Shell**: Tauri v2 with frameless transparent floating capsule (`260x56px`, always-on-top, non-focus-stealing) and dashboard window (`960x680px`) with system tray controls.
- **Global Shortcuts**: `tauri-plugin-global-shortcut` supporting Hold-to-Talk and Press-to-Toggle (`Alt + Space` default, customizable).
- **Audio Capture**: `cpal` (WASAPI input) with `rubato` resampling to 16kHz mono `f32` PCM and live RMS amplitude events (`dictation://rms`) for the 12-bar waveform.
- **Speech Engines**: Modular `TranscriptionEngine` trait supporting local Parakeet TDT v3 (`sherpa-onnx`), local Whisper Large v3 Turbo (`whisper-rs`), and optional BYOK HTTP endpoints (OpenAI-compatible / Sarvam AI / Smallest AI).
- **3-Tier Cleanup**:
  - `None`: Raw transcript output.
  - `Light`: Instant Rust regex removing filler words (`um`, `uh`, `like`), immediate stutter repeats, and spoken commands (`comma`, `period`, `question mark`, `new paragraph`, `scratch that`).
  - `Medium`: Local Ollama (`http://localhost:11434`) clarity rewrite.
- **App-Aware Styles**: Win32 `GetForegroundWindow` + `QueryFullProcessImageNameW` detects the active `.exe` and applies `Very Casual`, `Casual`, `Work`, or `Email` formatting.
- **Clipboard Auto-Paste**: `arboard` + `enigo` backs up the clipboard, writes cleaned text, waits 20ms, simulates `Ctrl + V`, and restores the original clipboard after 150ms (emitting `dictation://copied-fallback` if paste is blocked).
- **History & Vocabulary**: Local SQLite database storing raw and cleaned transcripts (with one-click "Use Original"), custom word replacements, and WPM/streak stats.

## Local Development

### Desktop App (`apps/desktop`)

```bash
cd apps/desktop
npm install
npm run tauri dev
```

To build the frontend only:

```bash
cd apps/desktop
npm run build
```

To check or test the Rust backend:

```bash
cd apps/desktop/src-tauri
cargo check
cargo test
```

### Marketing Website (`apps/web`)

```bash
cd apps/web
npm install
npm run dev
```

## License

Licensed under the [Apache License 2.0](LICENSE). Inspired by [BetterWispr](https://github.com/opennookorg/betterwispr).
