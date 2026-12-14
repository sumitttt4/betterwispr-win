//! Hands-free requests to the DeskWidgets notch.
//!
//! When DeskWidgets runs on this PC it writes `%APPDATA%\DeskWidgets\connect.json`
//! (`{ "port": 47821, "key": "…" }`, readable only by this Windows user). A wake word
//! dictation is then sent to the notch instead of being pasted: the notch shows the
//! listening state, and routes the text to Claude Code / Codex, a task or a focus sprint.
//!
//! Only text is sent, only to 127.0.0.1, and only when DeskWidgets is running. If the notch
//! can't be reached, the dictation is pasted as usual.

use serde::Deserialize;
use serde_json::json;
use std::path::PathBuf;
use std::time::Duration;

#[derive(Debug, Clone, Deserialize)]
pub struct NotchLink {
    pub port: u16,
    pub key: String,
}

fn connect_file() -> Option<PathBuf> {
    let appdata = std::env::var_os("APPDATA")?;
    Some(PathBuf::from(appdata).join("DeskWidgets").join("connect.json"))
}

/// Parses `connect.json`. Keys are 48 hex characters; anything else is ignored.
pub fn parse_link(raw: &str) -> Option<NotchLink> {
    let link: NotchLink = serde_json::from_str(raw).ok()?;
    let key_ok = link.key.len() == 48 && link.key.chars().all(|c| c.is_ascii_hexdigit());
    (key_ok && link.port >= 1024).then_some(link)
}

/// The notch's address and key, if DeskWidgets has been installed and run.
pub fn find() -> Option<NotchLink> {
    let raw = std::fs::read_to_string(connect_file()?).ok()?;
    parse_link(&raw)
}

fn client(timeout_ms: u64) -> Option<reqwest::Client> {
    reqwest::Client::builder()
        .no_proxy() // loopback only: never route through a system proxy
        .timeout(Duration::from_millis(timeout_ms))
        .build()
        .ok()
}

async fn post(link: &NotchLink, body: serde_json::Value, timeout_ms: u64) -> bool {
    let Some(c) = client(timeout_ms) else { return false };
    c.post(format!("http://127.0.0.1:{}/voice", link.port))
        .header("X-DeskWidgets-Key", &link.key)
        .json(&body)
        .send()
        .await
        .map(|r| r.status().is_success())
        .unwrap_or(false)
}

/// True when DeskWidgets is running and accepts voice (turned on in its Hub).
pub async fn is_listening(link: &NotchLink) -> bool {
    post(link, json!({ "state": "idle" }), 400).await
}

/// "listening" (with mic level 0..1), "thinking" or "idle". Best effort.
pub async fn send_state(link: &NotchLink, state: &str, level: f32) {
    let _ = post(link, json!({ "state": state, "level": level.clamp(0.0, 1.0) }), 400).await;
}

/// The final words. Returns false if the notch didn't take them (paste instead).
pub async fn send_text(link: &NotchLink, text: &str) -> bool {
    post(link, json!({ "text": text }), 1500).await
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_a_valid_link() {
        let key = "a".repeat(48);
        let link = parse_link(&format!(r#"{{"app":"DeskWidgets","port":47821,"key":"{key}","voice":"/voice"}}"#)).unwrap();
        assert_eq!(link.port, 47821);
        assert_eq!(link.key, key);
    }

    #[test]
    fn rejects_bad_links() {
        assert!(parse_link("not json").is_none());
        assert!(parse_link(r#"{"port":47821,"key":"short"}"#).is_none());
        assert!(parse_link(&format!(r#"{{"port":80,"key":"{}"}}"#, "a".repeat(48))).is_none());
        assert!(parse_link(&format!(r#"{{"port":47821,"key":"{}"}}"#, "z".repeat(48))).is_none());
    }
}
