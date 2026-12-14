# BetterWispr for Windows

Free, open-source (Apache 2.0), zero-account offline voice dictation for Windows. Hold `Alt + Space` in any app, speak naturally, and release to paste clean, app-styled text, with zero audio leaving your PC.

## Installing on Windows

Download `BetterWispr_<version>_x64-setup.exe` from [Releases](https://github.com/sumitttt4/betterwispr-win/releases/latest).

New open-source apps that aren't code-signed yet can trigger Microsoft Defender SmartScreen ("Windows protected your PC"). Click **More info**, then **Run anyway**. Every release also includes `SHA256SUMS.txt`, so you can check that the file you downloaded matches the one built by GitHub Actions:

```powershell
Get-FileHash .\BetterWispr_*_x64-setup.exe -Algorithm SHA256
```

The installer is built from this repository by the public [release workflow](.github/workflows/release.yml).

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

- **App Shell**: Tauri v2 with a frameless, transparent, non-focusable dictation overlay and a dashboard window (`960x680px`) with system tray controls. Closing the dashboard hides it to the tray.
- **Overlay Styles**: choose **Notch** (a Dynamic-Island-style pill hanging from the top edge of the screen that expands while you talk) or **Capsule** (floating pill above the taskbar) in Settings → Dictation Overlay. The overlay follows the monitor under your cursor.
- **Global Shortcuts**: `tauri-plugin-global-shortcut` supporting Hold-to-Talk and Press-to-Toggle (`Alt + Space` default, customizable).
- **Wake Word** (opt-in, Settings → Wake word): say "Hey Wispr" or any phrase you type to start a hands-free dictation that stops when you pause. A ~6 MB streaming keyword-spotting model (sherpa-onnx KWS zipformer) runs through the bundled sherpa-onnx C API; `src/wake.rs` turns typed phrases into model tokens. Audio is only fed to the spotter, never stored.
- **DeskWidgets notch** (`src/notch.rs`): when the [DeskWidgets](https://github.com/sumitttt4/widgets) notch is running, a wake word dictation goes to it instead of being pasted ("Ask Codex to fix the build", "Add task ship v1 tomorrow", "Start a 50 minute focus"). It reads `%APPDATA%\DeskWidgets\connect.json` and posts the listening state, mic level and final text to `127.0.0.1` only. If the notch isn't there, it pastes as usual. Settings → Wake word → Send to the DeskWidgets notch.
- **Audio Capture**: `cpal` (WASAPI input) with `rubato` resampling to 16kHz mono `f32` PCM and live RMS amplitude events (`dictation://rms`) for the 12-bar waveform.
- **Speech Engines**: Modular `TranscriptionEngine` trait supporting local Parakeet TDT v3 (`sherpa-onnx`), local Whisper Large v3 Turbo (`whisper.cpp`, bundled), and optional BYOK HTTP endpoints (OpenAI-compatible / Sarvam AI / Smallest AI).
- **3-Tier Cleanup**:
  - `None`: Raw transcript output.
  - `Light`: Instant Rust regex removing filler words (`um`, `uh`, `like`), immediate stutter repeats, and spoken commands (`comma`, `period`, `question mark`, `new paragraph`, `scratch that`).
  - `Medium`: Local Ollama (`http://localhost:11434`) clarity rewrite.
- **App-Aware Styles**: Win32 `GetForegroundWindow` + `QueryFullProcessImageNameW` detects the active `.exe` and applies `Very Casual`, `Casual`, `Work`, or `Email` formatting.
- **Clipboard Auto-Paste**: `arboard` + `enigo` backs up the clipboard, writes cleaned text, waits until hotkey modifiers are released, simulates `Ctrl + V`, and restores the original clipboard after 450ms (emitting `dictation://copied-fallback` if paste is blocked).
- **Local runtimes**: the installer bundles the speech runtimes (`sherpa-onnx-offline.exe` for Parakeet, `whisper-cli.exe` for Whisper, the wake word model); the app downloads model weights on first use. For local dev builds, run `bash scripts/fetch-runtimes.sh` in `apps/desktop` to fetch them.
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

To run the interface tests:

```bash
cd apps/desktop
npm test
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

## Contributing

Bug reports, ideas and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). When something breaks, **Settings → Privacy & Backup → Copy diagnostics** gives you a report to paste into the issue (no API keys, no dictations).

## License

Licensed under the [Apache License 2.0](LICENSE). Inspired by [BetterWispr](https://github.com/opennookorg/betterwispr).
