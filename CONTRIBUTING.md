# Contributing to BetterWispr for Windows

Thanks for helping. BetterWispr is a small, offline-first project, so a few guidelines keep it that way.

## Ground rules

- **Privacy first.** Audio and text must never leave the user's PC unless they explicitly turn on a BYOK provider. No telemetry, analytics or crash uploads. The only network calls are model downloads and the optional once-per-launch update check.
- **Windows-native.** The app targets Windows 10/11 x64. Platform code lives behind `#[cfg(windows)]` so the crate still builds and tests on Linux/macOS.
- **Keep settings backward compatible.** New `AppSettings` fields need a default (`#[serde(default)]`) so older saved settings still load.

## Getting set up

```bash
# Desktop app
cd apps/desktop
npm install
bash scripts/fetch-runtimes.sh   # speech runtimes for local builds
npm run tauri dev

# Website
cd apps/web
npm install
npm run dev
```

## Before you open a pull request

```bash
cd apps/desktop && npm run build && npm test
cd apps/desktop/src-tauri && cargo test
cd apps/web && npm run build
```

CI runs the same checks, builds the Windows installer and smoke-tests it (the app starts and a second launch hands over to the first).

- Keep pull requests focused: one fix or feature each.
- Add a test for logic you change: Rust unit tests next to the code, interface tests in `apps/desktop/src/__tests__`.
- Include a screenshot for UI changes, in light and dark mode.

## Reporting bugs

Open an issue using the **Bug report** template and paste the output of **Settings → Privacy & Backup → Copy diagnostics**. It includes the app version, models and recent errors, and never your API key or dictations.

## License

By contributing you agree that your work is licensed under the [Apache License 2.0](LICENSE).
