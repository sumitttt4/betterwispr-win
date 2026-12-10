use anyhow::{anyhow, Result};
use arboard::Clipboard;
use enigo::{Direction, Enigo, Key, Keyboard, Settings};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::time::Duration;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum AppToneStyle {
    VeryCasual,
    Casual,
    Work,
    Email,
}

impl Default for AppToneStyle {
    fn default() -> Self {
        Self::Work
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppStyleRule {
    pub app_exe: String,
    pub display_name: String,
    pub style: AppToneStyle,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ForegroundContext {
    pub exe_name: String,
    pub style: AppToneStyle,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum InjectionOutcome {
    Pasted,
    CopiedFallback { reason: String },
}

/// Default Windows app-to-tone mapping rules.
pub fn default_app_style_rules() -> Vec<AppStyleRule> {
    vec![
        AppStyleRule {
            app_exe: "whatsapp.exe".into(),
            display_name: "WhatsApp".into(),
            style: AppToneStyle::VeryCasual,
        },
        AppStyleRule {
            app_exe: "discord.exe".into(),
            display_name: "Discord".into(),
            style: AppToneStyle::VeryCasual,
        },
        AppStyleRule {
            app_exe: "telegram.exe".into(),
            display_name: "Telegram".into(),
            style: AppToneStyle::VeryCasual,
        },
        AppStyleRule {
            app_exe: "slack.exe".into(),
            display_name: "Slack".into(),
            style: AppToneStyle::Casual,
        },
        AppStyleRule {
            app_exe: "ms-teams.exe".into(),
            display_name: "Microsoft Teams".into(),
            style: AppToneStyle::Casual,
        },
        AppStyleRule {
            app_exe: "code.exe".into(),
            display_name: "VS Code".into(),
            style: AppToneStyle::Work,
        },
        AppStyleRule {
            app_exe: "cursor.exe".into(),
            display_name: "Cursor".into(),
            style: AppToneStyle::Work,
        },
        AppStyleRule {
            app_exe: "notion.exe".into(),
            display_name: "Notion".into(),
            style: AppToneStyle::Work,
        },
        AppStyleRule {
            app_exe: "outlook.exe".into(),
            display_name: "Outlook".into(),
            style: AppToneStyle::Email,
        },
        AppStyleRule {
            app_exe: "olk.exe".into(),
            display_name: "Outlook (New)".into(),
            style: AppToneStyle::Email,
        },
        AppStyleRule {
            app_exe: "thunderbird.exe".into(),
            display_name: "Thunderbird".into(),
            style: AppToneStyle::Email,
        },
    ]
}

/// Detects the active foreground process `.exe` name on Windows using
/// Win32 `GetForegroundWindow` + `QueryFullProcessImageNameW`.
pub fn detect_foreground_exe() -> Option<String> {
    #[cfg(target_os = "windows")]
    {
        use std::path::Path;
        use windows::core::PWSTR;
        use windows::Win32::Foundation::CloseHandle;
        use windows::Win32::System::Threading::{
            OpenProcess, QueryFullProcessImageNameW, PROCESS_NAME_WIN32,
            PROCESS_QUERY_LIMITED_INFORMATION,
        };
        use windows::Win32::UI::WindowsAndMessaging::{
            GetForegroundWindow, GetWindowThreadProcessId,
        };

        unsafe {
            let hwnd = GetForegroundWindow();
            if hwnd.0.is_null() {
                return None;
            }

            let mut pid: u32 = 0;
            GetWindowThreadProcessId(hwnd, Some(&mut pid));
            if pid == 0 {
                return None;
            }

            let handle = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid).ok()?;
            let mut buf = vec![0u16; 512];
            let mut len = buf.len() as u32;
            let ok = QueryFullProcessImageNameW(
                handle,
                PROCESS_NAME_WIN32,
                PWSTR(buf.as_mut_ptr()),
                &mut len,
            )
            .is_ok();
            let _ = CloseHandle(handle);

            if !ok || len == 0 {
                return None;
            }

            let full_path = String::from_utf16_lossy(&buf[..len as usize]);
            let file_name = Path::new(&full_path)
                .file_name()?
                .to_string_lossy()
                .to_lowercase();
            Some(file_name)
        }
    }

    #[cfg(not(target_os = "windows"))]
    {
        None
    }
}

/// Resolves the tone style for the active foreground `.exe` against user rules.
pub fn resolve_foreground_context(rules: &[AppStyleRule]) -> ForegroundContext {
    let exe_name = detect_foreground_exe().unwrap_or_else(|| "unknown.exe".to_string());
    let map: HashMap<String, AppToneStyle> = rules
        .iter()
        .map(|r| (r.app_exe.to_lowercase(), r.style))
        .collect();

    let style = map
        .get(&exe_name.to_lowercase())
        .copied()
        .unwrap_or(AppToneStyle::Work);

    ForegroundContext { exe_name, style }
}

/// Writes text to the system clipboard directly (used by "Use Original" restore button).
pub fn copy_to_clipboard(text: &str) -> Result<()> {
    let mut clipboard = Clipboard::new().map_err(|e| anyhow!("Clipboard unavailable: {e}"))?;
    clipboard
        .set_text(text.to_string())
        .map_err(|e| anyhow!("Failed to write clipboard: {e}"))?;
    Ok(())
}

/// Backs up existing clipboard text via `arboard`, writes cleaned transcript,
/// waits 20ms, simulates `Ctrl + V` via `enigo`, and restores original clipboard after 150ms.
/// If input injection fails or is blocked (e.g. elevated admin window), keeps transcript in
/// the clipboard and returns `InjectionOutcome::CopiedFallback`.
pub fn inject_text(text: &str, restore_clipboard: bool) -> InjectionOutcome {
    let mut clipboard = match Clipboard::new() {
        Ok(c) => c,
        Err(err) => {
            return InjectionOutcome::CopiedFallback {
                reason: format!("Clipboard unavailable: {err}"),
            };
        }
    };

    let previous_text = clipboard.get_text().ok();

    if let Err(err) = clipboard.set_text(text.to_string()) {
        return InjectionOutcome::CopiedFallback {
            reason: format!("Failed to write transcript to clipboard: {err}"),
        };
    }

    // Wait 20ms so clipboard managers and target apps observe the new contents
    std::thread::sleep(Duration::from_millis(20));

    let paste_res = simulate_ctrl_v();
    if let Err(err) = paste_res {
        // Leave transcript in clipboard so the user can manually Ctrl+V
        return InjectionOutcome::CopiedFallback {
            reason: format!("Auto-paste blocked or failed ({err}). Transcript kept in clipboard."),
        };
    }

    if restore_clipboard {
        std::thread::sleep(Duration::from_millis(150));
        if let Some(prev) = previous_text {
            let _ = clipboard.set_text(prev);
        }
    }

    InjectionOutcome::Pasted
}

fn simulate_ctrl_v() -> Result<()> {
    let mut enigo = Enigo::new(&Settings::default())
        .map_err(|e| anyhow!("Enigo input driver unavailable: {e}"))?;

    enigo
        .key(Key::Control, Direction::Press)
        .map_err(|e| anyhow!("Ctrl press failed: {e}"))?;
    enigo
        .key(Key::Unicode('v'), Direction::Click)
        .map_err(|e| anyhow!("V click failed: {e}"))?;
    enigo
        .key(Key::Control, Direction::Release)
        .map_err(|e| anyhow!("Ctrl release failed: {e}"))?;

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn default_rules_cover_major_apps() {
        let rules = default_app_style_rules();
        assert!(rules
            .iter()
            .any(|r| r.app_exe == "whatsapp.exe" && r.style == AppToneStyle::VeryCasual));
        assert!(rules
            .iter()
            .any(|r| r.app_exe == "slack.exe" && r.style == AppToneStyle::Casual));
        assert!(rules
            .iter()
            .any(|r| r.app_exe == "outlook.exe" && r.style == AppToneStyle::Email));
    }
}
