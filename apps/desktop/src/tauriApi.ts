import type {
  UpdateInfo,
  WakeStatus,
  AppSettings,
  AppStyleRule,
  AppToneStyle,
  AudioDeviceInfo,
  CleanupMode,
  CleanupResult,
  DictationStatusPayload,
  DownloadProgressEvent,
  InsightsSummary,
  MeetingNoteRecord,
  ModelDescriptor,
  RmsPayload,
  TranscriptRecord,
  VocabularyEntry,
} from "./types";

declare global {
  interface Window {
    __TAURI_INTERNALS__?: unknown;
  }
}

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && Boolean(window.__TAURI_INTERNALS__);
}

async function tauriInvoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<T>(cmd, args);
}

export async function listenEvent<T>(
  event: string,
  handler: (payload: T) => void,
): Promise<() => void> {
  if (!isTauriRuntime()) {
    return () => {};
  }
  const { listen } = await import("@tauri-apps/api/event");
  const unlisten = await listen<T>(event, (ev) => handler(ev.payload));
  return unlisten;
}

// ---------- Fallback browser preview state (used when running Vite outside Tauri) ----------

let previewSettings: AppSettings = {
  shortcut: "Alt+Space",
  triggerMode: "hold_to_talk",
  activeModelId: "parakeet-tdt-v3",
  cleanupMode: "light",
  inputDevice: "default",
  language: "en",
  restoreClipboard: true,
  showCapsulePartials: true,
  overlayStyle: "notch",
  overlayTheme: "dark",
  appTheme: (new URLSearchParams(window.location.search).get("theme") as AppSettings["appTheme"]) || "light",
  accentColor: "#10B981",
  pet: "🐶",
  petImage: "",
  launchAtLogin: false,
  launchMinimized: false,
  cancelWithEscape: true,
  pasteLastShortcut: "",
  silenceAutoStopMs: 0,
  wakeWordEnabled: false,
  wakeWord: "Hey Wispr",
  wakeWordSensitivity: 3,
  wakeToNotch: true,
  maxRecordingSecs: 300,
  soundCues: true,
  soundVolume: 40,
  addTrailingSpace: false,
  numbersAsDigits: false,
  spokenEmoji: false,
  translateToEnglish: false,
  appBehaviors: [{ appExe: "keepass.exe", disabled: true, pressEnter: false, typeText: false, skipHistory: true, language: "" }],
  saveHistory: true,
  historyRetentionDays: 0,
  overlayMonitor: "cursor",
  overlayOffset: 0,
  overlayOpacity: 100,
  overlayHoldMs: 900,
  checkForUpdates: true,
  onboardingCompleted: new URLSearchParams(window.location.search).get("onboarding") !== "1",
  ollamaUrl: "http://localhost:11434",
  ollamaModel: "llama3.2:3b",
  byok: {
    enabled: false,
    provider: "openai",
    endpoint: "https://api.openai.com/v1/audio/transcriptions",
    apiKey: "",
    model: "whisper-1",
    language: "en",
  },
};

let previewHistory: TranscriptRecord[] = [
  {
    id: "rec-1",
    createdAt: new Date(Date.now() - 12 * 60_000).toISOString(),
    rawText:
      "um hey team i i pushed the windows release build comma can you check the installer before we tag v0.1 question mark",
    cleanedText:
      "Hey team, I pushed the Windows release build. Can you check the installer before we tag v0.1?",
    appExe: "slack.exe",
    style: "casual",
    modelId: "parakeet-tdt-v3",
    cleanupMode: "light",
    durationMs: 7400,
    wordCount: 18,
    wordsCleaned: 4,
    wpm: 146,
  },
  {
    id: "rec-2",
    createdAt: new Date(Date.now() - 55 * 60_000).toISOString(),
    rawText:
      "uh hi sarah comma thanks for sending the spec period new paragraph let us review the audio latency benchmarks tomorrow morning",
    cleanedText:
      "Hi Sarah, thanks for sending the spec.\n\nLet us review the audio latency benchmarks tomorrow morning.",
    appExe: "outlook.exe",
    style: "email",
    modelId: "parakeet-tdt-v3",
    cleanupMode: "light",
    durationMs: 6800,
    wordCount: 16,
    wordsCleaned: 5,
    wpm: 152,
  },
  {
    id: "rec-3",
    createdAt: new Date(Date.now() - 3 * 3600_000).toISOString(),
    rawText: "um grabbing coffee in five scratch that grabbing coffee in ten",
    cleanedText: "grabbing coffee in ten",
    appExe: "whatsapp.exe",
    style: "very_casual",
    modelId: "parakeet-tdt-v3",
    cleanupMode: "light",
    durationMs: 3100,
    wordCount: 4,
    wordsCleaned: 7,
    wpm: 138,
  },
];

let previewVocab: VocabularyEntry[] = [
  { id: "v-1", spoken: "better whisper", replacement: "BetterWispr", caseSensitive: false },
  { id: "v-2", spoken: "parakeet tdt", replacement: "Parakeet TDT v3", caseSensitive: false },
  { id: "v-3", spoken: "wasapi", replacement: "WASAPI", caseSensitive: false },
  { id: "v-4", spoken: "tauri", replacement: "Tauri v2", caseSensitive: false },
];

let previewStyles: AppStyleRule[] = [
  { appExe: "whatsapp.exe", displayName: "WhatsApp", style: "very_casual" },
  { appExe: "discord.exe", displayName: "Discord", style: "very_casual" },
  { appExe: "slack.exe", displayName: "Slack", style: "casual" },
  { appExe: "ms-teams.exe", displayName: "Microsoft Teams", style: "casual" },
  { appExe: "code.exe", displayName: "VS Code", style: "work" },
  { appExe: "notion.exe", displayName: "Notion", style: "work" },
  { appExe: "outlook.exe", displayName: "Outlook", style: "email" },
];

let previewModels: ModelDescriptor[] = [
  {
    id: "parakeet-tdt-v3",
    name: "Parakeet TDT v3 (INT8)",
    engine: "sherpa-onnx",
    description:
      "Ultra-fast local speech model with live partial captions and 25 European languages.",
    diskSizeMb: 640,
    ramUsageMb: 850,
    languages: "25 languages",
    streamingPartials: true,
    recommended: true,
    downloadUrl: "",
    fileName: "parakeet-tdt-v3/encoder.int8.onnx",
    installed: true,
  },
  {
    id: "whisper-large-v3-turbo",
    name: "Whisper Large v3 Turbo (Q5_0)",
    engine: "whisper-rs",
    description:
      "High-accuracy multilingual dictation that runs on your CPU. Slower than Parakeet, but covers 99 languages.",
    diskSizeMb: 574,
    ramUsageMb: 1100,
    languages: "99 languages",
    streamingPartials: false,
    recommended: false,
    downloadUrl: "",
    fileName: "whisper-large-v3-turbo.bin",
    installed: false,
  },
  {
    id: "whisper-small-en",
    name: "Whisper Small English (Q5_1)",
    engine: "whisper-rs",
    description: "Small, quick English-only engine for low-RAM laptops.",
    diskSizeMb: 190,
    ramUsageMb: 420,
    languages: "English",
    streamingPartials: false,
    recommended: false,
    downloadUrl: "",
    fileName: "whisper-small-en.bin",
    installed: false,
  },
];

let previewMeetings: MeetingNoteRecord[] = [
  {
    id: "m-1",
    createdAt: new Date(Date.now() - 86_400_000).toISOString(),
    title: "Windows v0.1 Release Sync",
    durationMs: 1_140_000,
    segments: [
      {
        speaker: "Me",
        timestamp: "00:14",
        text: "Parakeet TDT v3 is running under 180ms end-to-end on CPU via WASAPI capture.",
      },
      {
        speaker: "Them",
        timestamp: "00:39",
        text: "Great. Make sure we keep clipboard auto-restore enabled and show the Copied badge on admin windows.",
      },
      {
        speaker: "Me",
        timestamp: "01:02",
        text: "Done. We also wired up GitHub Actions to sign and publish both NSIS and MSI bundles.",
      },
    ],
    summary:
      "Confirmed sub-200ms local Parakeet dictation latency on Windows. Verified clipboard fallback behavior for elevated windows and automated NSIS/MSI release workflow.",
  },
];

function previewCleanup(raw: string, mode: CleanupMode, style: AppToneStyle): CleanupResult {
  if (mode === "none") {
    return { rawText: raw, cleanedText: raw.trim(), wordsRemoved: 0, usedOllama: false };
  }
  let text = raw
    .replace(/([^.!?\n]*?)\s*\bscratch that\b[,.!?]*\s*/gi, " ")
    .replace(/\s*\bnew paragraph\b[,.]*\s*/gi, "\n\n")
    .replace(/\s*\bquestion mark\b/gi, "?")
    .replace(/\s*\bperiod\b/gi, ".")
    .replace(/\s*\bcomma\b/gi, ",")
    .replace(/(?:^|[\s,])\b(?:um+|uh+|er+|ah+|you know)\b[,]?(?=\s|$|[.!?])/gi, " ")
    .replace(/\b(\w+)\s+\1\b/gi, "$1")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .trim();

  for (const v of previewVocab) {
    const re = new RegExp(`\\b${v.spoken.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, v.caseSensitive ? "g" : "gi");
    text = text.replace(re, v.replacement);
  }

  if (text.length > 0) {
    text = text[0].toUpperCase() + text.slice(1);
    if (/[A-Za-z0-9]$/.test(text)) text += ".";
  }
  if (style === "very_casual") {
    text = text.replace(/\.$/, "");
    if (text.length > 0 && !(text[0] === "I" && (text[1] === " " || text[1] === "'"))) {
      text = text[0].toLowerCase() + text.slice(1);
    }
  } else if (style === "casual" && text.length < 90 && (text.match(/[.!?]/g) || []).length <= 1) {
    text = text.replace(/\.$/, "");
  }

  const rawCount = raw.trim().split(/\s+/).filter(Boolean).length;
  const cleanCount = text.trim().split(/\s+/).filter(Boolean).length;
  return {
    rawText: raw.trim(),
    cleanedText: text,
    wordsRemoved: Math.max(0, rawCount - cleanCount),
    usedOllama: mode === "medium",
  };
}

// ---------- Unified API exported to UI components ----------

export const api = {
  async getSettings(): Promise<AppSettings> {
    if (isTauriRuntime()) return tauriInvoke("get_settings");
    return { ...previewSettings };
  },

  async updateSettings(settings: AppSettings): Promise<AppSettings> {
    if (isTauriRuntime()) return tauriInvoke("update_settings", { settings });
    previewSettings = { ...settings };
    return { ...previewSettings };
  },

  async listHistory(query?: string): Promise<TranscriptRecord[]> {
    if (isTauriRuntime()) return tauriInvoke("list_history", { query: query || null, limit: 100 });
    const q = (query || "").trim().toLowerCase();
    if (!q) return [...previewHistory];
    return previewHistory.filter(
      (r) =>
        r.cleanedText.toLowerCase().includes(q) ||
        r.rawText.toLowerCase().includes(q) ||
        r.appExe.toLowerCase().includes(q),
    );
  },

  async deleteHistoryItem(id: string): Promise<void> {
    if (isTauriRuntime()) return tauriInvoke("delete_history_item", { id });
    previewHistory = previewHistory.filter((r) => r.id !== id);
  },

  async copyText(text: string): Promise<void> {
    if (isTauriRuntime()) return tauriInvoke("copy_text", { text });
    await navigator.clipboard?.writeText(text);
  },

  async listVocabulary(): Promise<VocabularyEntry[]> {
    if (isTauriRuntime()) return tauriInvoke("list_vocabulary");
    return [...previewVocab];
  },

  async upsertVocabulary(entry: VocabularyEntry): Promise<VocabularyEntry[]> {
    if (isTauriRuntime()) return tauriInvoke("upsert_vocabulary", { entry });
    const id = entry.id || `v-${Date.now()}`;
    const idx = previewVocab.findIndex((v) => v.id === id);
    const next = { ...entry, id };
    if (idx >= 0) previewVocab[idx] = next;
    else previewVocab.push(next);
    return [...previewVocab];
  },

  async deleteVocabulary(id: string): Promise<VocabularyEntry[]> {
    if (isTauriRuntime()) return tauriInvoke("delete_vocabulary", { id });
    previewVocab = previewVocab.filter((v) => v.id !== id);
    return [...previewVocab];
  },

  async listAppStyles(): Promise<AppStyleRule[]> {
    if (isTauriRuntime()) return tauriInvoke("list_app_styles");
    return [...previewStyles];
  },

  async upsertAppStyle(rule: AppStyleRule): Promise<AppStyleRule[]> {
    if (isTauriRuntime()) return tauriInvoke("upsert_app_style", { rule });
    const exe = rule.appExe.toLowerCase();
    const idx = previewStyles.findIndex((s) => s.appExe === exe);
    const next = { ...rule, appExe: exe };
    if (idx >= 0) previewStyles[idx] = next;
    else previewStyles.push(next);
    return [...previewStyles];
  },

  async deleteAppStyle(appExe: string): Promise<AppStyleRule[]> {
    if (isTauriRuntime()) return tauriInvoke("delete_app_style", { appExe });
    previewStyles = previewStyles.filter((s) => s.appExe !== appExe.toLowerCase());
    return [...previewStyles];
  },

  async getInsights(): Promise<InsightsSummary> {
    if (isTauriRuntime()) return tauriInvoke("get_insights");
    const totalWords = previewHistory.reduce((acc, r) => acc + r.wordCount, 0) + 4280;
    const wordsCleaned = previewHistory.reduce((acc, r) => acc + r.wordsCleaned, 0) + 312;
    return {
      totalWords,
      averageWpm: 148,
      wordsCleaned,
      streakDays: 9,
      totalDictations: previewHistory.length + 142,
      minutesSaved: 78.4,
    };
  },

  async listModels(): Promise<ModelDescriptor[]> {
    if (isTauriRuntime()) return tauriInvoke("list_models");
    return [...previewModels];
  },

  async downloadModel(
    modelId: string,
    onPreviewProgress?: (ev: DownloadProgressEvent) => void,
  ): Promise<ModelDescriptor> {
    if (isTauriRuntime()) return tauriInvoke("download_model", { modelId });
    for (let pct = 10; pct <= 100; pct += 15) {
      await new Promise((r) => setTimeout(r, 180));
      onPreviewProgress?.({
        modelId,
        downloadedBytes: pct * 6_400_000,
        totalBytes: 640_000_000,
        percent: Math.min(100, pct),
        status: pct >= 100 ? "completed" : "downloading",
      });
    }
    previewModels = previewModels.map((m) => (m.id === modelId ? { ...m, installed: true } : m));
    return previewModels.find((m) => m.id === modelId)!;
  },

  async deleteModel(modelId: string): Promise<ModelDescriptor[]> {
    if (isTauriRuntime()) return tauriInvoke("delete_model", { modelId });
    previewModels = previewModels.map((m) => (m.id === modelId ? { ...m, installed: false } : m));
    return [...previewModels];
  },

  async listInputDevices(): Promise<AudioDeviceInfo[]> {
    if (isTauriRuntime()) return tauriInvoke("list_input_devices");
    return [
      { name: "Default Microphone (WASAPI)", isDefault: true },
      { name: "USB Condenser Mic (WASAPI)", isDefault: false },
    ];
  },

  async startManualRecording(): Promise<void> {
    if (isTauriRuntime()) return tauriInvoke("start_manual_recording");
  },

  async stopManualRecording(): Promise<void> {
    if (isTauriRuntime()) return tauriInvoke("stop_manual_recording");
  },

  async testCleanup(rawText: string, mode: CleanupMode, style: AppToneStyle): Promise<CleanupResult> {
    if (isTauriRuntime()) return tauriInvoke("test_cleanup", { rawText, mode, style });
    return previewCleanup(rawText, mode, style);
  },

  async listMeetingNotes(): Promise<MeetingNoteRecord[]> {
    if (isTauriRuntime()) return tauriInvoke("list_meeting_notes");
    return [...previewMeetings];
  },

  async startMeetingRecording(): Promise<{ recording: boolean; elapsedMs: number; loopbackAvailable: boolean }> {
    if (isTauriRuntime()) return tauriInvoke("start_meeting_recording");
    return { recording: true, elapsedMs: 0, loopbackAvailable: true };
  },

  async stopMeetingRecording(title?: string): Promise<MeetingNoteRecord> {
    if (isTauriRuntime()) return tauriInvoke("stop_meeting_recording", { title: title || null });
    const note: MeetingNoteRecord = {
      id: `m-${Date.now()}`,
      createdAt: new Date().toISOString(),
      title: title?.trim() || "New Local Meeting Note",
      durationMs: 42_000,
      segments: [
        {
          speaker: "Me",
          timestamp: "00:04",
          text: "Captured locally via WASAPI mic input.",
        },
        {
          speaker: "Them",
          timestamp: "00:15",
          text: "Captured locally via Windows WASAPI loopback with zero virtual cables.",
        },
      ],
      summary:
        "Dual-stream Mic (Me) and WASAPI Loopback (Them) recording completed locally and summarized.",
    };
    previewMeetings = [note, ...previewMeetings];
    return note;
  },

  async setShortcutsPaused(paused: boolean): Promise<boolean> {
    if (isTauriRuntime()) return tauriInvoke("set_shortcuts_paused", { paused });
    return paused;
  },

  async startMicTest(device: string): Promise<void> {
    if (isTauriRuntime()) return tauriInvoke("start_mic_test", { device });
  },

  async stopMicTest(): Promise<void> {
    if (isTauriRuntime()) return tauriInvoke("stop_mic_test");
  },

  async previewOverlay(): Promise<void> {
    if (isTauriRuntime()) return tauriInvoke("preview_overlay");
  },

  /** Writes a backup JSON to Documents and returns its path (browser preview: downloads it). */
  async exportBackup(): Promise<string> {
    if (isTauriRuntime()) return tauriInvoke("export_backup");
    const blob = new Blob(
      [JSON.stringify({ format: "betterwispr-backup", version: 1, exportedAt: new Date().toISOString(), settings: { ...previewSettings, byok: { ...previewSettings.byok, apiKey: "" } }, vocabulary: previewVocab, appStyles: previewStyles }, null, 2)],
      { type: "application/json" },
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "BetterWispr-backup.json";
    a.click();
    return "Downloads/BetterWispr-backup.json";
  },

  /** Imports vocabulary + styles and returns the backup's settings (not yet saved). */
  async importBackup(json: string): Promise<AppSettings> {
    if (isTauriRuntime()) return tauriInvoke("import_backup", { json });
    const data = JSON.parse(json);
    if (data?.format !== "betterwispr-backup") throw new Error("That file isn't a BetterWispr backup.");
    return { ...previewSettings, ...data.settings, onboardingCompleted: true };
  },

  async checkForUpdate(): Promise<UpdateInfo | null> {
    if (isTauriRuntime()) return tauriInvoke("check_for_update");
    // Browser preview: ?update=1 shows the banner.
    if (new URLSearchParams(window.location.search).get("update") === "1") {
      return { current: "0.1.0", latest: "0.2.0", url: "https://github.com/sumitttt4/betterwispr-win/releases/latest", notes: "" };
    }
    return null;
  },

  async diagnosticsReport(): Promise<string> {
    if (isTauriRuntime()) return tauriInvoke("diagnostics_report");
    return `BetterWispr (browser preview)\nUser agent: ${navigator.userAgent}\n`;
  },

  async openProjectUrl(url: string): Promise<void> {
    if (isTauriRuntime()) return tauriInvoke("open_project_url", { url });
    window.open(url, "_blank", "noopener");
  },

  async pasteLast(): Promise<void> {
    if (isTauriRuntime()) return tauriInvoke("paste_last");
  },

  async playChime(volume: number): Promise<void> {
    if (isTauriRuntime()) return tauriInvoke("play_chime", { volume });
    // Browser preview: approximate the bell with WebAudio.
    const ctx = new AudioContext();
    [660, 990].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = f;
      g.gain.value = (volume / 100) * 0.15;
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.06);
      o.stop(ctx.currentTime + i * 0.06 + 0.08);
    });
  },

  async getWakeStatus(): Promise<WakeStatus> {
    if (isTauriRuntime()) return tauriInvoke("get_wake_status");
    return { active: previewSettings.wakeWordEnabled, phrase: previewSettings.wakeWord, error: null };
  },

  async getShortcutsPaused(): Promise<boolean> {
    if (isTauriRuntime()) return tauriInvoke("get_shortcuts_paused");
    return false;
  },
};

export type { DictationStatusPayload, DownloadProgressEvent, RmsPayload };
