export type CleanupMode = "none" | "light" | "medium";

export type AppToneStyle = "very_casual" | "casual" | "work" | "email";

export type ShortcutTriggerMode = "hold_to_talk" | "press_to_toggle";

export type OverlayStyle = "capsule" | "notch";

export type OverlayTheme = "dark" | "light";

export type AppTheme = "system" | "light" | "dark";

export type OverlayMonitor = "cursor" | "primary";

export interface AppBehavior {
  appExe: string;
  disabled: boolean;
  pressEnter: boolean;
  typeText: boolean;
  skipHistory: boolean;
  /** Spoken language for this app ("" = global setting). */
  language: string;
}

export interface ByokConfig {
  enabled: boolean;
  provider: "openai" | "sarvam" | "smallest";
  endpoint: string;
  apiKey: string;
  model: string;
  language: string;
}

export interface AppSettings {
  shortcut: string;
  triggerMode: ShortcutTriggerMode;
  activeModelId: string;
  cleanupMode: CleanupMode;
  inputDevice: string;
  language: string;
  restoreClipboard: boolean;
  showCapsulePartials: boolean;
  overlayStyle: OverlayStyle;
  overlayTheme: OverlayTheme;
  appTheme: AppTheme;
  accentColor: string;
  pet: string;
  petImage: string;
  launchAtLogin: boolean;
  launchMinimized: boolean;
  onboardingCompleted: boolean;
  cancelWithEscape: boolean;
  pasteLastShortcut: string;
  silenceAutoStopMs: number;
  wakeWordEnabled: boolean;
  wakeWord: string;
  wakeWordSensitivity: number;
  wakeToNotch: boolean;
  maxRecordingSecs: number;
  soundCues: boolean;
  soundVolume: number;
  addTrailingSpace: boolean;
  numbersAsDigits: boolean;
  spokenEmoji: boolean;
  translateToEnglish: boolean;
  appBehaviors: AppBehavior[];
  saveHistory: boolean;
  historyRetentionDays: number;
  overlayMonitor: OverlayMonitor;
  overlayOffset: number;
  overlayOpacity: number;
  overlayHoldMs: number;
  checkForUpdates: boolean;
  ollamaUrl: string;
  ollamaModel: string;
  byok: ByokConfig;
}

export interface TranscriptRecord {
  id: string;
  createdAt: string;
  rawText: string;
  cleanedText: string;
  appExe: string;
  style: AppToneStyle;
  modelId: string;
  cleanupMode: CleanupMode;
  durationMs: number;
  wordCount: number;
  wordsCleaned: number;
  wpm: number;
}

export interface VocabularyEntry {
  id: string;
  spoken: string;
  replacement: string;
  caseSensitive: boolean;
}

export interface AppStyleRule {
  appExe: string;
  displayName: string;
  style: AppToneStyle;
}

export interface InsightsSummary {
  totalWords: number;
  averageWpm: number;
  wordsCleaned: number;
  streakDays: number;
  totalDictations: number;
  minutesSaved: number;
}

export interface ModelDescriptor {
  id: string;
  name: string;
  engine: string;
  description: string;
  diskSizeMb: number;
  ramUsageMb: number;
  languages: string;
  streamingPartials: boolean;
  recommended: boolean;
  downloadUrl: string;
  fileName: string;
  installed: boolean;
  runtimeReady?: boolean;
}

export interface DownloadProgressEvent {
  modelId: string;
  downloadedBytes: number;
  totalBytes: number;
  percent: number;
  status: string;
}

export interface AudioDeviceInfo {
  name: string;
  isDefault: boolean;
}

export interface RmsPayload {
  rms: number;
  peak: number;
  bars: number[];
  elapsedMs: number;
}

export interface DictationStatusPayload {
  phase: "idle" | "listening" | "transcribing" | "pasted" | "copied" | "error";
  partialText: string;
  message?: string | null;
  appExe?: string | null;
  style?: AppToneStyle | null;
}

export interface CleanupResult {
  rawText: string;
  cleanedText: string;
  wordsRemoved: number;
  usedOllama: boolean;
}

export interface MeetingSegment {
  speaker: "Me" | "Them";
  timestamp: string;
  text: string;
}

export interface MeetingNoteRecord {
  id: string;
  createdAt: string;
  title: string;
  durationMs: number;
  segments: MeetingSegment[];
  summary: string;
}

export interface WakeStatus {
  active: boolean;
  phrase: string;
  error: string | null;
}

export interface UpdateInfo {
  current: string;
  latest: string;
  url: string;
  notes: string;
}
