import { useEffect, useState } from "react";
import {
  History,
  Cpu,
  SlidersHorizontal,
  BookOpen,
  Users,
  BarChart3,
  Settings as SettingsIcon,
  Search,
  Copy,
  RotateCcw,
  Trash2,
  Check,
  Download,
  Plus,
  Pause,
  Play,
  Mic,
  Sparkles,
  Sun,
  Moon,
} from "lucide-react";
import { api, listenEvent } from "../tauriApi";
import { formatShortcut } from "../customization";
import { lookFromSettings } from "./Capsule";
import { CatMark } from "./CatMark";
import { AppThemePicker, AppearancePicker, OverlayPreview, ShortcutRecorder, Toggle } from "./Customize";
import { AppRulesSection, OutputSection, OverlayPlacement, PrivacySection, RecordingSection, ShortcutExtras, WakeWordSection } from "./SettingsControls";
import type {
  UpdateInfo,
  AppSettings,
  AppStyleRule,
  AppToneStyle,
  AudioDeviceInfo,
  CleanupMode,
  DownloadProgressEvent,
  InsightsSummary,
  MeetingNoteRecord,
  ModelDescriptor,
  TranscriptRecord,
  VocabularyEntry,
} from "../types";

type NavSection =
  | "history"
  | "models"
  | "styles"
  | "vocabulary"
  | "meetings"
  | "insights"
  | "settings";

interface DashboardProps {
  settings: AppSettings;
  models: ModelDescriptor[];
  onSettingsChanged: (next: AppSettings) => void;
  onModelsChanged: (next: ModelDescriptor[]) => void;
  onRestartOnboarding: () => void;
}

const STYLE_LABELS: Record<AppToneStyle, string> = {
  very_casual: "Very Casual",
  casual: "Casual",
  work: "Work",
  email: "Email",
};

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof History }[] = [
  { id: "history", label: "History", icon: History },
  { id: "models", label: "Models", icon: Cpu },
  { id: "styles", label: "Styles", icon: SlidersHorizontal },
  { id: "vocabulary", label: "Vocabulary", icon: BookOpen },
  { id: "meetings", label: "Meeting Notes", icon: Users },
  { id: "insights", label: "Insights", icon: BarChart3 },
  { id: "settings", label: "Settings", icon: SettingsIcon },
];

export function Dashboard({
  settings,
  models,
  onSettingsChanged,
  onModelsChanged,
  onRestartOnboarding,
}: DashboardProps) {
  const [section, setSection] = useState<NavSection>("history");
  const [history, setHistory] = useState<TranscriptRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showRawIds, setShowRawIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [vocabulary, setVocabulary] = useState<VocabularyEntry[]>([]);
  const [newSpoken, setNewSpoken] = useState("");
  const [newReplacement, setNewReplacement] = useState("");
  const [newCaseSensitive, setNewCaseSensitive] = useState(false);

  const [appStyles, setAppStyles] = useState<AppStyleRule[]>([]);
  const [newAppExe, setNewAppExe] = useState("");
  const [newAppName, setNewAppName] = useState("");
  const [newAppTone, setNewAppTone] = useState<AppToneStyle>("work");
  const [playgroundInput, setPlaygroundInput] = useState(
    "um hey team i i pushed the windows installer comma can you test it before lunch question mark",
  );
  const [playgroundTone, setPlaygroundTone] = useState<AppToneStyle>("casual");
  const [playgroundOutput, setPlaygroundOutput] = useState("");

  const [meetings, setMeetings] = useState<MeetingNoteRecord[]>([]);
  const [selectedMeetingId, setSelectedMeetingId] = useState<string | null>(null);
  const [meetingRecording, setMeetingRecording] = useState(false);
  const [meetingTitle, setMeetingTitle] = useState("");
  const [meetingElapsedSec, setMeetingElapsedSec] = useState(0);
  const [meetingBusy, setMeetingBusy] = useState(false);

  const [insights, setInsights] = useState<InsightsSummary | null>(null);
  const [devices, setDevices] = useState<AudioDeviceInfo[]>([]);
  const [paused, setPaused] = useState(false);

  const [downloadMap, setDownloadMap] = useState<Record<string, DownloadProgressEvent>>({});
  const [downloadErrors, setDownloadErrors] = useState<Record<string, string>>({});
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [update, setUpdate] = useState<UpdateInfo | null>(null);

  // One quiet check per launch; failures (offline, rate limits) are ignored.
  useEffect(() => {
    if (!settings.checkForUpdates) return;
    api.checkForUpdate().then(setUpdate).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.checkForUpdates]);

  async function refreshAll() {
    const [hist, vocab, styles, ins, devs, mtgs, isPaused] = await Promise.all([
      api.listHistory(searchQuery),
      api.listVocabulary(),
      api.listAppStyles(),
      api.getInsights(),
      api.listInputDevices(),
      api.listMeetingNotes(),
      api.getShortcutsPaused(),
    ]);
    setHistory(hist);
    setVocabulary(vocab);
    setAppStyles(styles);
    setInsights(ins);
    setDevices(devs);
    setMeetings(mtgs);
    if (!selectedMeetingId && mtgs.length > 0) {
      setSelectedMeetingId(mtgs[0].id);
    }
    setPaused(isPaused);
  }

  useEffect(() => {
    refreshAll();
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      api.listHistory(searchQuery).then(setHistory);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    let unlistenSaved: (() => void) | undefined;
    let unlistenDl: (() => void) | undefined;
    let unlistenPaused: (() => void) | undefined;

    listenEvent<TranscriptRecord>("dictation://transcript-saved", (rec) => {
      setHistory((prev) => [rec, ...prev]);
      api.getInsights().then(setInsights);
    }).then((fn) => {
      unlistenSaved = fn;
    });

    listenEvent<DownloadProgressEvent>("models://download-progress", (ev) => {
      setDownloadMap((prev) => ({ ...prev, [ev.modelId]: ev }));
    }).then((fn) => {
      unlistenDl = fn;
    });

    listenEvent<boolean>("dictation://shortcuts-paused", (val) => {
      setPaused(val);
    }).then((fn) => {
      unlistenPaused = fn;
    });

    return () => {
      unlistenSaved?.();
      unlistenDl?.();
      unlistenPaused?.();
    };
  }, []);

  async function handleCopy(text: string, badgeKey: string) {
    await api.copyText(text);
    setCopiedId(badgeKey);
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === badgeKey ? null : cur));
    }, 1600);
  }

  async function handleDeleteHistory(id: string) {
    await api.deleteHistoryItem(id);
    setHistory((prev) => prev.filter((item) => item.id !== id));
    api.getInsights().then(setInsights);
  }

  async function handleDownloadModel(modelId: string) {
    setDownloadMap((prev) => ({
      ...prev,
      [modelId]: {
        modelId,
        downloadedBytes: 0,
        totalBytes: 100,
        percent: 2,
        status: "connecting",
      },
    }));
    setDownloadErrors((prev) => {
      const next = { ...prev };
      delete next[modelId];
      return next;
    });
    try {
      await api.downloadModel(modelId, (ev) => {
        setDownloadMap((prev) => ({ ...prev, [modelId]: ev }));
      });
    } catch (err) {
      setDownloadErrors((prev) => ({ ...prev, [modelId]: String(err) }));
    } finally {
      onModelsChanged(await api.listModels());
      window.setTimeout(() => {
        setDownloadMap((prev) => {
          const next = { ...prev };
          delete next[modelId];
          return next;
        });
      }, 900);
    }
  }

  async function handleDeleteModel(modelId: string) {
    const updated = await api.deleteModel(modelId);
    onModelsChanged(updated);
  }

  async function handleSaveSettings(patch: Partial<AppSettings>) {
    try {
      const next = await api.updateSettings({ ...settings, ...patch });
      setSettingsError(null);
      onSettingsChanged(next);
    } catch (err) {
      // e.g. the chosen hotkey is already taken by another app
      setSettingsError(String(err));
    }
  }

  async function handleAddVocab(e: React.FormEvent) {
    e.preventDefault();
    if (!newSpoken.trim() || !newReplacement.trim()) return;
    const next = await api.upsertVocabulary({
      id: "",
      spoken: newSpoken.trim(),
      replacement: newReplacement.trim(),
      caseSensitive: newCaseSensitive,
    });
    setVocabulary(next);
    setNewSpoken("");
    setNewReplacement("");
    setNewCaseSensitive(false);
  }

  async function handleAddAppStyle(e: React.FormEvent) {
    e.preventDefault();
    if (!newAppExe.trim()) return;
    const exe = newAppExe.trim().toLowerCase().endsWith(".exe")
      ? newAppExe.trim().toLowerCase()
      : `${newAppExe.trim().toLowerCase()}.exe`;
    const next = await api.upsertAppStyle({
      appExe: exe,
      displayName: newAppName.trim() || exe.replace(".exe", ""),
      style: newAppTone,
    });
    setAppStyles(next);
    setNewAppExe("");
    setNewAppName("");
  }

  async function handleTogglePause() {
    const next = await api.setShortcutsPaused(!paused);
    setPaused(next);
  }

  async function runStylePlayground() {
    const res = await api.testCleanup(playgroundInput, settings.cleanupMode, playgroundTone);
    setPlaygroundOutput(res.cleanedText);
  }

  useEffect(() => {
    if (!meetingRecording) return;
    const timer = window.setInterval(() => {
      setMeetingElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [meetingRecording]);

  async function handleToggleMeetingRecording() {
    if (meetingBusy) return;
    setMeetingBusy(true);
    try {
      if (!meetingRecording) {
        await api.startMeetingRecording();
        setMeetingElapsedSec(0);
        setMeetingRecording(true);
      } else {
        const note = await api.stopMeetingRecording(meetingTitle);
        setMeetingRecording(false);
        setMeetingTitle("");
        const updated = await api.listMeetingNotes();
        setMeetings(updated.length > 0 ? updated : [note]);
        setSelectedMeetingId(note.id);
      }
    } finally {
      setMeetingBusy(false);
    }
  }

  const activeModel = models.find((m) => m.id === settings.activeModelId) || models[0];
  const selectedMeeting = meetings.find((m) => m.id === selectedMeetingId) || meetings[0];

  return (
    <div className="h-screen w-screen flex bg-canvas text-ink overflow-hidden">
      {/* Left Sidebar */}
      <aside className="w-[228px] shrink-0 bg-surface border-r border-line flex flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between px-2 py-1.5 mb-5">
            <div className="flex items-center gap-2.5">
              <CatMark size={30} paused={paused} />
              <div>
                <div className="text-[14px] font-semibold leading-tight tracking-tight">
                  BetterWispr
                </div>
                <div className="font-mono-code text-[10px] text-muted">Windows Local</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const isCurrentlyDark =
                  settings.appTheme === "dark" ||
                  (settings.appTheme === "system" &&
                    window.matchMedia("(prefers-color-scheme: dark)").matches);
                handleSaveSettings({ appTheme: isCurrentlyDark ? "light" : "dark" });
              }}
              title="Switch light or dark theme"
              aria-label="Switch light or dark theme"
              className="h-7 w-7 rounded-lg border border-line bg-canvas text-muted hover:text-ink hover:border-line-strong flex items-center justify-center transition-colors shrink-0"
            >
              {settings.appTheme === "dark" ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          <nav className="space-y-0.5" aria-label="Dashboard sections">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13.5px] transition-colors ${
                    active
                      ? "bg-canvas text-ink font-medium border border-line"
                      : "text-muted hover:text-ink hover:bg-canvas/70 border border-transparent"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {update && (
          <div className="mb-2.5 p-3 rounded-xl bg-surface border border-line-strong">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-ink">Update available</span>
              <button
                type="button"
                aria-label="Dismiss update"
                onClick={() => setUpdate(null)}
                className="text-faint hover:text-ink text-[14px] leading-none"
              >
                ×
              </button>
            </div>
            <p className="text-[11.5px] text-muted mt-0.5">
              Version {update.latest} is out (you have {update.current}).
            </p>
            <button
              type="button"
              onClick={() => api.openProjectUrl(update.url)}
              className="mt-2 w-full py-1.5 rounded-lg bg-ink text-on-ink text-[12px] font-medium"
            >
              Get the update
            </button>
          </div>
        )}

        {/* Bottom Shortcut & Status Pill */}
        <div className="p-3 rounded-xl bg-canvas border border-line space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-medium text-muted">Shortcut</span>
            <span className="font-mono-code text-[11px] px-1.5 py-0.5 rounded bg-surface border border-line text-ink">
              {formatShortcut(settings.shortcut)}
            </span>
          </div>

          <div className="flex items-center justify-between text-[11.5px]">
            <span className="text-muted">Engine</span>
            <span className="font-mono-code text-[11px] text-ink truncate max-w-[115px]">
              {settings.byok.enabled ? `BYOK (${settings.byok.provider})` : activeModel?.name.split(" ")[0]}
            </span>
          </div>

          <button
            type="button"
            onClick={handleTogglePause}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-surface border border-line text-[12px] font-medium text-ink hover:border-ink transition-colors"
          >
            {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
            {paused ? "Resume Shortcuts" : "Pause Shortcuts"}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto px-8 py-7">
        {/* HISTORY */}
        {section === "history" && (
          <div className="max-w-[740px] mx-auto space-y-5">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h1 className="font-display text-[34px] leading-none text-ink">History</h1>
                <p className="text-[13.5px] text-muted mt-1.5">
                  Stored locally in SQLite. Compare raw speech with cleaned output or restore the original.
                </p>
              </div>
              <div className="font-mono-code text-[11.5px] text-muted px-2.5 py-1 rounded-md bg-surface border border-line">
                {history.length} saved
              </div>
            </div>

            <div className="relative">
              <Search className="h-4 w-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search transcripts or apps (e.g. slack.exe, outlook.exe)..."
                className="w-full h-10 pl-10 pr-4 rounded-xl bg-surface border border-line text-[13.5px] placeholder:text-faint focus:outline-none focus:border-ink"
              />
            </div>

            {history.length === 0 ? (
              <div className="bg-surface border border-line rounded-2xl p-10 text-center">
                <p className="text-[14px] text-ink font-medium">No dictations yet</p>
                <p className="text-[13px] text-muted mt-1">
                  Hold{" "}
                  <span className="font-mono-code px-1.5 py-0.5 rounded bg-canvas border border-line">
                    {formatShortcut(settings.shortcut)}
                  </span>{" "}
                  anywhere on Windows to start dictating.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {history.map((item) => {
                  const showingRaw = Boolean(showRawIds[item.id]);
                  return (
                    <article
                      key={item.id}
                      className="bg-surface border border-line rounded-xl p-4 transition-colors hover:border-line-strong"
                    >
                      <div className="flex items-center justify-between gap-3 mb-2.5">
                        <div className="flex items-center flex-wrap gap-2">
                          <span className="font-mono-code text-[11px] px-2 py-0.5 rounded bg-canvas border border-line text-ink">
                            {item.appExe}
                          </span>
                          <span className="text-[11.5px] px-2 py-0.5 rounded bg-canvas border border-line text-muted">
                            {STYLE_LABELS[item.style]}
                          </span>
                          <span className="font-mono-code text-[11px] text-muted">
                            {item.wpm} wpm
                          </span>
                          {item.wordsCleaned > 0 && (
                            <span className="font-mono-code text-[11px] text-live">
                              -{item.wordsCleaned} fillers
                            </span>
                          )}
                        </div>
                        <span className="font-mono-code text-[11px] text-muted">
                          {new Date(item.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      <p className="text-[14px] leading-relaxed text-ink whitespace-pre-wrap">
                        {showingRaw ? item.rawText : item.cleanedText}
                      </p>

                      {showingRaw && (
                        <div className="mt-2 text-[11.5px] text-muted font-mono-code">
                          Showing unedited raw transcript
                        </div>
                      )}

                      <div className="mt-3.5 pt-3 border-t border-subtle flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopy(item.cleanedText, `clean-${item.id}`)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-canvas border border-line text-[12px] font-medium text-ink hover:border-ink"
                          >
                            {copiedId === `clean-${item.id}` ? (
                              <Check className="h-3 w-3 text-live" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            {copiedId === `clean-${item.id}` ? "Copied" : "Copy"}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setShowRawIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }));
                              handleCopy(item.rawText, `raw-${item.id}`);
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface border border-line text-[12px] text-muted hover:text-ink hover:border-ink"
                          >
                            <RotateCcw className="h-3 w-3" />
                            {copiedId === `raw-${item.id}`
                              ? "Original Copied"
                              : showingRaw
                                ? "Show Cleaned"
                                : "Use Original"}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteHistory(item.id)}
                          className="p-1.5 rounded-md text-faint hover:text-ink hover:bg-canvas"
                          aria-label="Delete transcript"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* MODELS */}
        {section === "models" && (
          <div className="max-w-[740px] mx-auto space-y-5">
            <div>
              <h1 className="font-display text-[34px] leading-none text-ink">Local Models</h1>
              <p className="text-[13.5px] text-muted mt-1.5">
                Weights stay in your local AppData directory. Switch between Parakeet TDT v3 and Whisper Large v3 Turbo anytime.
              </p>
            </div>

            <div className="space-y-3">
              {models.map((model) => {
                const isActive = settings.activeModelId === model.id && !settings.byok.enabled;
                const progress = downloadMap[model.id];
                return (
                  <div
                    key={model.id}
                    className={`bg-surface rounded-xl p-5 border transition-colors ${
                      isActive ? "border-ink" : "border-line"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-[15px] font-semibold text-ink">{model.name}</h2>
                          <span className="font-mono-code text-[10.5px] px-2 py-0.5 rounded bg-canvas border border-line text-muted">
                            {model.engine}
                          </span>
                          {model.recommended && (
                            <span className="font-mono-code text-[10.5px] px-2 py-0.5 rounded bg-live/10 text-live">
                              Recommended
                            </span>
                          )}
                          {model.streamingPartials && (
                            <span className="font-mono-code text-[10.5px] px-2 py-0.5 rounded bg-canvas border border-line text-ink">
                              Live Partials
                            </span>
                          )}
                        </div>
                        <p className="text-[13px] text-muted mt-1.5">{model.description}</p>
                        <div className="mt-3 flex items-center gap-4 font-mono-code text-[11.5px] text-muted">
                          <span>Disk: {model.diskSizeMb} MB</span>
                          <span>RAM/VRAM: {model.ramUsageMb} MB</span>
                          <span>{model.languages}</span>
                        </div>
                        {model.installed && model.runtimeReady === false && (
                          <p className="mt-2.5 text-[12px] text-warn">
                            The {model.engine} runtime is missing from this install, so this model can't run yet. Reinstall BetterWispr to restore it.
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {model.installed ? (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                handleSaveSettings({
                                  activeModelId: model.id,
                                  byok: { ...settings.byok, enabled: false },
                                })
                              }
                              className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium border ${
                                isActive
                                  ? "bg-ink text-on-ink border-ink"
                                  : "bg-surface text-ink border-line hover:border-ink"
                              }`}
                            >
                              {isActive ? "Active" : "Use Model"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteModel(model.id)}
                              className="p-2 rounded-lg border border-line text-muted hover:text-ink hover:border-ink"
                              aria-label={`Delete ${model.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            disabled={Boolean(progress)}
                            onClick={() => handleDownloadModel(model.id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-ink text-on-ink text-[12.5px] font-medium hover:bg-ink-hover disabled:opacity-50"
                          >
                            <Download className="h-3.5 w-3.5" />
                            {progress ? `${Math.round(progress.percent)}%` : "Download"}
                          </button>
                        )}
                      </div>
                    </div>

                    {downloadErrors[model.id] && !progress && (
                      <p className="mt-3 text-[12px] text-danger bg-danger-bg border border-danger-line rounded-lg px-3 py-2">
                        Download failed: {downloadErrors[model.id]}
                      </p>
                    )}

                    {progress && (
                      <div className="mt-4 space-y-1.5">
                        <div className="flex justify-between font-mono-code text-[11px] text-muted">
                          <span>{progress.status === "completed" ? "Installed" : "Downloading weights..."}</span>
                          <span>{Math.round(progress.percent)}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-line overflow-hidden">
                          <div
                            className="h-full bg-ink transition-all duration-150"
                            style={{ width: `${Math.round(progress.percent)}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* STYLES */}
        {section === "styles" && (
          <div className="max-w-[740px] mx-auto space-y-6">
            <div>
              <h1 className="font-display text-[34px] leading-none text-ink">App-Aware Styles</h1>
              <p className="text-[13.5px] text-muted mt-1.5">
                Win32 detects the active foreground <span className="font-mono-code text-[12px]">.exe</span> and adapts punctuation and tone automatically.
              </p>
            </div>

            <form
              onSubmit={handleAddAppStyle}
              className="bg-surface border border-line rounded-xl p-4 grid grid-cols-12 gap-3 items-end"
            >
              <div className="col-span-4">
                <label className="block text-[11.5px] font-medium text-muted mb-1">
                  Executable (.exe)
                </label>
                <input
                  value={newAppExe}
                  onChange={(e) => setNewAppExe(e.target.value)}
                  placeholder="obsidian.exe"
                  className="w-full h-9 px-3 rounded-lg bg-canvas border border-line font-mono-code text-[12.5px] focus:outline-none focus:border-ink"
                />
              </div>
              <div className="col-span-4">
                <label className="block text-[11.5px] font-medium text-muted mb-1">
                  Display name
                </label>
                <input
                  value={newAppName}
                  onChange={(e) => setNewAppName(e.target.value)}
                  placeholder="Obsidian"
                  className="w-full h-9 px-3 rounded-lg bg-canvas border border-line text-[13px] focus:outline-none focus:border-ink"
                />
              </div>
              <div className="col-span-3">
                <label className="block text-[11.5px] font-medium text-muted mb-1">Tone</label>
                <select
                  value={newAppTone}
                  onChange={(e) => setNewAppTone(e.target.value as AppToneStyle)}
                  className="w-full h-9 px-2.5 rounded-lg bg-canvas border border-line text-[13px] focus:outline-none focus:border-ink"
                >
                  <option value="very_casual">Very Casual</option>
                  <option value="casual">Casual</option>
                  <option value="work">Work</option>
                  <option value="email">Email</option>
                </select>
              </div>
              <div className="col-span-1">
                <button
                  type="submit"
                  className="w-full h-9 rounded-lg bg-ink text-on-ink flex items-center justify-center hover:bg-ink-hover"
                  aria-label="Add app style rule"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </form>

            <div className="bg-surface border border-line rounded-xl divide-y divide-subtle">
              {appStyles.map((rule) => (
                <div key={rule.appExe} className="px-4 py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="text-[13.5px] font-medium text-ink">
                      {rule.displayName}
                    </span>
                    <span className="font-mono-code text-[11.5px] text-muted px-2 py-0.5 rounded bg-canvas border border-line">
                      {rule.appExe}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={rule.style}
                      onChange={async (e) => {
                        const next = await api.upsertAppStyle({
                          ...rule,
                          style: e.target.value as AppToneStyle,
                        });
                        setAppStyles(next);
                      }}
                      className="h-8 px-2.5 rounded-lg bg-canvas border border-line text-[12.5px] focus:outline-none focus:border-ink"
                    >
                      <option value="very_casual">Very Casual</option>
                      <option value="casual">Casual</option>
                      <option value="work">Work</option>
                      <option value="email">Email</option>
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        const next = await api.deleteAppStyle(rule.appExe);
                        setAppStyles(next);
                      }}
                      className="p-1.5 text-faint hover:text-ink"
                      aria-label={`Remove ${rule.displayName}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Live Cleanup & Tone Tester */}
            <div className="bg-surface border border-line rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[14px] font-semibold">Test Cleanup &amp; Tone Pipeline</h2>
                <div className="flex items-center gap-1.5">
                  {(["very_casual", "casual", "work", "email"] as AppToneStyle[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setPlaygroundTone(t)}
                      className={`px-2.5 py-1 rounded-md text-[12px] border ${
                        playgroundTone === t
                          ? "bg-ink text-on-ink border-ink"
                          : "bg-canvas text-muted border-line"
                      }`}
                    >
                      {STYLE_LABELS[t]}
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                value={playgroundInput}
                onChange={(e) => setPlaygroundInput(e.target.value)}
                rows={2}
                className="w-full p-3 rounded-lg bg-canvas border border-line text-[13px] focus:outline-none focus:border-ink resize-none"
              />
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-muted">
                  Active mode: <span className="font-mono-code text-ink">{settings.cleanupMode}</span>
                </span>
                <button
                  type="button"
                  onClick={runStylePlayground}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink text-on-ink text-[12.5px] font-medium hover:bg-ink-hover"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Run Cleanup
                </button>
              </div>
              {playgroundOutput && (
                <div className="p-3 rounded-lg bg-canvas border border-line text-[13.5px] text-ink">
                  {playgroundOutput}
                </div>
              )}
            </div>
          </div>
        )}

        {/* VOCABULARY */}
        {section === "vocabulary" && (
          <div className="max-w-[740px] mx-auto space-y-5">
            <div>
              <h1 className="font-display text-[34px] leading-none text-ink">Vocabulary</h1>
              <p className="text-[13.5px] text-muted mt-1.5">
                Custom product names, acronyms, and teammate names applied automatically before pasting.
              </p>
            </div>

            <form
              onSubmit={handleAddVocab}
              className="bg-surface border border-line rounded-xl p-4 grid grid-cols-12 gap-3 items-end"
            >
              <div className="col-span-5">
                <label className="block text-[11.5px] font-medium text-muted mb-1">
                  Spoken phrase
                </label>
                <input
                  value={newSpoken}
                  onChange={(e) => setNewSpoken(e.target.value)}
                  placeholder="e.g. sherpa onyx"
                  className="w-full h-9 px-3 rounded-lg bg-canvas border border-line text-[13px] focus:outline-none focus:border-ink"
                />
              </div>
              <div className="col-span-5">
                <label className="block text-[11.5px] font-medium text-muted mb-1">
                  Replace with
                </label>
                <input
                  value={newReplacement}
                  onChange={(e) => setNewReplacement(e.target.value)}
                  placeholder="e.g. sherpa-onnx"
                  className="w-full h-9 px-3 rounded-lg bg-canvas border border-line font-mono-code text-[12.5px] focus:outline-none focus:border-ink"
                />
              </div>
              <div className="col-span-2">
                <button
                  type="submit"
                  className="w-full h-9 rounded-lg bg-ink text-on-ink text-[12.5px] font-medium hover:bg-ink-hover"
                >
                  Add Rule
                </button>
              </div>
              <label className="col-span-12 flex items-center gap-2 text-[12px] text-muted">
                <input
                  type="checkbox"
                  checked={newCaseSensitive}
                  onChange={(e) => setNewCaseSensitive(e.target.checked)}
                  className="rounded border-line"
                />
                Case sensitive match
              </label>
            </form>

            <div className="bg-surface border border-line rounded-xl divide-y divide-subtle">
              {vocabulary.map((entry) => (
                <div key={entry.id} className="px-4 py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 text-[13.5px]">
                    <span className="text-muted">&ldquo;{entry.spoken}&rdquo;</span>
                    <span className="text-faint">&rarr;</span>
                    <span className="font-mono-code text-[12.5px] px-2 py-0.5 rounded bg-canvas border border-line text-ink">
                      {entry.replacement}
                    </span>
                    {entry.caseSensitive && (
                      <span className="font-mono-code text-[10px] text-muted">Aa</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const next = await api.deleteVocabulary(entry.id);
                      setVocabulary(next);
                    }}
                    className="p-1.5 text-faint hover:text-ink"
                    aria-label="Delete vocabulary rule"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MEETING NOTES */}
        {section === "meetings" && (
          <div className="max-w-[740px] mx-auto space-y-5">
            <div className="flex items-end justify-between gap-4 flex-wrap">
              <div>
                <h1 className="font-display text-[34px] leading-none text-ink">Meeting Notes</h1>
                <p className="text-[13.5px] text-muted mt-1.5">
                  Dual-stream Mic (Me) + Windows WASAPI Loopback (Them) for Zoom, Meet, and Teams without virtual audio cables.
                </p>
              </div>
              <span className="font-mono-code text-[11px] px-2.5 py-1 rounded-md bg-surface border border-line text-muted">
                WASAPI Loopback
              </span>
            </div>

            {/* Dual-stream Recorder Bar */}
            <div className="bg-surface border border-line rounded-xl p-4 flex items-center justify-between gap-3 flex-wrap">
              <input
                value={meetingTitle}
                onChange={(e) => setMeetingTitle(e.target.value)}
                placeholder="Meeting title (e.g. Weekly Design Sync)..."
                disabled={meetingRecording}
                className="flex-1 min-w-[200px] h-9 px-3 rounded-lg bg-canvas border border-line text-[13px] focus:outline-none focus:border-ink"
              />
              <div className="flex items-center gap-3">
                {meetingRecording && (
                  <span className="inline-flex items-center gap-1.5 font-mono-code text-[12px] text-live tabular-nums">
                    <span className="h-2 w-2 rounded-full bg-live animate-pulse" />
                    {String(Math.floor(meetingElapsedSec / 60)).padStart(2, "0")}:
                    {String(meetingElapsedSec % 60).padStart(2, "0")}
                  </span>
                )}
                <button
                  type="button"
                  disabled={meetingBusy}
                  onClick={handleToggleMeetingRecording}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-[12.5px] font-medium transition-colors ${
                    meetingRecording
                      ? "bg-ink text-on-ink hover:bg-ink-hover"
                      : "bg-surface border border-ink text-ink hover:bg-canvas"
                  }`}
                >
                  <Mic className="h-3.5 w-3.5" />
                  {meetingRecording ? "Stop & Summarize" : "Record Meeting"}
                </button>
              </div>
            </div>

            {meetings.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {meetings.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMeetingId(m.id)}
                    className={`px-3 py-1.5 rounded-lg text-[12.5px] border shrink-0 ${
                      selectedMeeting?.id === m.id
                        ? "bg-ink text-on-ink border-ink"
                        : "bg-surface text-muted border-line hover:text-ink"
                    }`}
                  >
                    {m.title}
                  </button>
                ))}
              </div>
            )}

            {selectedMeeting ? (
              <div className="bg-surface border border-line rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-subtle pb-3">
                  <div>
                    <h2 className="text-[16px] font-semibold text-ink">
                      {selectedMeeting.title}
                    </h2>
                    <div className="font-mono-code text-[11.5px] text-muted mt-0.5">
                      {Math.round(selectedMeeting.durationMs / 60_000)} min · Local Ollama Summary
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(selectedMeeting.summary, "meeting-summary")}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-canvas border border-line text-[12px] font-medium hover:border-ink"
                  >
                    {copiedId === "meeting-summary" ? (
                      <Check className="h-3.5 w-3.5 text-live" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    Copy Summary
                  </button>
                </div>

                <div className="p-3.5 rounded-lg bg-canvas border border-line">
                  <div className="font-mono-code text-[10.5px] uppercase tracking-wider text-muted mb-1">
                    Summary
                  </div>
                  <p className="text-[13.5px] leading-relaxed text-ink">
                    {selectedMeeting.summary}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <div className="font-mono-code text-[10.5px] uppercase tracking-wider text-muted">
                    Dual-Stream Transcript
                  </div>
                  {selectedMeeting.segments.map((seg, i) => (
                    <div key={i} className="flex items-start gap-3 text-[13.5px]">
                      <span
                        className={`font-mono-code text-[11px] px-2 py-0.5 rounded shrink-0 border ${
                          seg.speaker === "Me"
                            ? "bg-ink text-on-ink border-ink"
                            : "bg-canvas text-muted border-line"
                        }`}
                      >
                        {seg.speaker}
                      </span>
                      <span className="font-mono-code text-[11px] text-faint mt-0.5">
                        {seg.timestamp}
                      </span>
                      <p className="text-ink leading-relaxed">{seg.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-surface border border-line rounded-xl p-8 text-center text-[13.5px] text-muted">
                No recorded meetings yet. Start a WASAPI Loopback session during your next call.
              </div>
            )}
          </div>
        )}

        {/* INSIGHTS */}
        {section === "insights" && insights && (
          <div className="max-w-[740px] mx-auto space-y-5">
            <div>
              <h1 className="font-display text-[34px] leading-none text-ink">Insights</h1>
              <p className="text-[13.5px] text-muted mt-1.5">
                Computed entirely from your local SQLite history. Zero telemetry or analytics leave your device.
              </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-surface border border-line rounded-xl p-4">
                <div className="text-[12px] text-muted">Words Spoken</div>
                <div className="font-mono-code text-[26px] font-medium text-ink mt-1">
                  {insights.totalWords.toLocaleString()}
                </div>
              </div>
              <div className="bg-surface border border-line rounded-xl p-4">
                <div className="text-[12px] text-muted">Average Pace</div>
                <div className="font-mono-code text-[26px] font-medium text-ink mt-1">
                  {insights.averageWpm || 0}
                  <span className="text-[12px] text-muted ml-1">wpm</span>
                </div>
              </div>
              <div className="bg-surface border border-line rounded-xl p-4">
                <div className="text-[12px] text-muted">Fillers Cleaned</div>
                <div className="font-mono-code text-[26px] font-medium text-live mt-1">
                  {insights.wordsCleaned.toLocaleString()}
                </div>
              </div>
              <div className="bg-surface border border-line rounded-xl p-4">
                <div className="text-[12px] text-muted">Current Streak</div>
                <div className="font-mono-code text-[26px] font-medium text-ink mt-1">
                  {insights.streakDays}
                  <span className="text-[12px] text-muted ml-1">days</span>
                </div>
              </div>
            </div>

            <div className="bg-surface border border-line rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-[14.5px] font-semibold text-ink">
                    Voice vs. Keyboard Speed
                  </h2>
                  <p className="text-[12.5px] text-muted">
                    Estimated {insights.minutesSaved} minutes saved compared to 40 WPM typing.
                  </p>
                </div>
                <span className="font-mono-code text-[12px] text-live">
                  {insights.averageWpm > 0
                    ? `${(insights.averageWpm / 40).toFixed(1)}x faster`
                    : "3.7x faster"}
                </span>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-[12px] mb-1">
                    <span className="text-muted">Average Keyboard Typing</span>
                    <span className="font-mono-code text-muted">40 wpm</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-canvas border border-line overflow-hidden">
                    <div className="h-full bg-line-strong" style={{ width: "26%" }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-[12px] mb-1">
                    <span className="font-medium text-ink">BetterWispr Voice</span>
                    <span className="font-mono-code text-ink">
                      {insights.averageWpm || 150} wpm
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-canvas border border-line overflow-hidden">
                    <div
                      className="h-full bg-ink"
                      style={{
                        width: `${Math.min(100, Math.round(((insights.averageWpm || 150) / 160) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SETTINGS */}
        {section === "settings" && (
          <div className="max-w-[740px] mx-auto space-y-5">
            <div>
              <h1 className="font-display text-[34px] leading-none text-ink">Settings</h1>
              <p className="text-[13.5px] text-muted mt-1.5">
                Hotkeys, recording, output, per-app rules, the overlay, privacy and backups.
              </p>
            </div>

            {settingsError && (
              <div className="text-[12.5px] text-danger bg-danger-bg border border-danger-line rounded-lg px-3 py-2">
                {settingsError}
              </div>
            )}

            {/* Shortcut & Trigger Mode */}
            <section className="bg-surface border border-line rounded-xl p-5 space-y-4">
              <h2 className="text-[14px] font-semibold">Global Shortcut</h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] text-muted mb-1.5">Hotkey binding</label>
                  <ShortcutRecorder value={settings.shortcut} onChange={(shortcut) => handleSaveSettings({ shortcut })} />
                </div>

                <div>
                  <label className="block text-[12px] text-muted mb-1.5">Trigger behavior</label>
                  <select
                    value={settings.triggerMode}
                    onChange={(e) =>
                      handleSaveSettings({
                        triggerMode: e.target.value as AppSettings["triggerMode"],
                      })
                    }
                    className="w-full h-9 px-3 rounded-lg bg-canvas border border-line text-[13px] focus:outline-none focus:border-ink"
                  >
                    <option value="hold_to_talk">Hold-to-Talk (release to paste)</option>
                    <option value="press_to_toggle">Press-to-Toggle (press again to stop)</option>
                  </select>
                </div>
              </div>
              <ShortcutExtras settings={settings} save={handleSaveSettings} />
            </section>

            <WakeWordSection settings={settings} save={handleSaveSettings} />

            <RecordingSection settings={settings} save={handleSaveSettings} />

            {/* Cleanup Mode */}
            <section className="bg-surface border border-line rounded-xl p-5 space-y-4">
              <h2 className="text-[14px] font-semibold">3-Tier Cleanup</h2>
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    { id: "none", title: "None", desc: "Raw speech output as transcribed." },
                    {
                      id: "light",
                      title: "Light (Instant)",
                      desc: "Rust regex strips fillers, repeats, and spoken commands.",
                    },
                    {
                      id: "medium",
                      title: "Medium (Ollama)",
                      desc: "Local Ollama rewrite for clarity and structure.",
                    },
                  ] as { id: CleanupMode; title: string; desc: string }[]
                ).map((tier) => (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => handleSaveSettings({ cleanupMode: tier.id })}
                    className={`p-3 rounded-xl text-left border transition-colors ${
                      settings.cleanupMode === tier.id
                        ? "border-ink bg-canvas"
                        : "border-line bg-surface hover:border-line-strong"
                    }`}
                  >
                    <div className="text-[13px] font-medium text-ink">{tier.title}</div>
                    <div className="text-[11.5px] text-muted mt-1 leading-snug">{tier.desc}</div>
                  </button>
                ))}
              </div>

              {settings.cleanupMode === "medium" && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11.5px] text-muted mb-1">Ollama URL</label>
                    <input
                      value={settings.ollamaUrl}
                      onChange={(e) => handleSaveSettings({ ollamaUrl: e.target.value })}
                      className="w-full h-9 px-3 rounded-lg bg-canvas border border-line font-mono-code text-[12px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] text-muted mb-1">Local model</label>
                    <input
                      value={settings.ollamaModel}
                      onChange={(e) => handleSaveSettings({ ollamaModel: e.target.value })}
                      className="w-full h-9 px-3 rounded-lg bg-canvas border border-line font-mono-code text-[12px]"
                    />
                  </div>
                </div>
              )}
            </section>

            <OutputSection settings={settings} save={handleSaveSettings} />
            <AppRulesSection settings={settings} save={handleSaveSettings} />

            {/* Appearance: overlay position, theme, accent and pet */}
            <section className="bg-surface border border-line rounded-xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-[14px] font-semibold">Appearance</h2>
                  <p className="text-[12px] text-muted mt-0.5">
                    Style the listening indicator however you like. It never takes focus from your app.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => api.previewOverlay()}
                  className="shrink-0 px-3 py-1.5 rounded-lg border border-line text-[12.5px] font-medium hover:border-ink"
                >
                  Show on screen
                </button>
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-[13px] font-medium">App theme</div>
                  <div className="text-[12px] text-muted">Light, dark, or follow your Windows setting.</div>
                </div>
                <div className="w-[300px]">
                  <AppThemePicker value={settings.appTheme} onChange={(appTheme) => handleSaveSettings({ appTheme })} />
                </div>
              </div>

              <OverlayPreview look={lookFromSettings(settings)} shortcut={settings.shortcut} />
              <AppearancePicker look={lookFromSettings(settings)} onChange={(p) => handleSaveSettings(p)} />

              <div className="flex items-center justify-between pt-1">
                <div>
                  <div className="text-[13px] font-medium">Show live captions in the overlay</div>
                  <div className="text-[12px] text-muted">
                    Shows partial text while you speak (Parakeet), instead of the waveform.
                  </div>
                </div>
                <Toggle
                  checked={settings.showCapsulePartials}
                  onChange={(v) => handleSaveSettings({ showCapsulePartials: v })}
                  label="Show live captions"
                />
              </div>
              <OverlayPlacement settings={settings} save={handleSaveSettings} />
            </section>

            {/* Startup */}
            <section className="bg-surface border border-line rounded-xl p-5 space-y-4">
              <h2 className="text-[14px] font-semibold">Startup</h2>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[13px] font-medium">Launch at Windows sign-in</div>
                  <div className="text-[12px] text-muted">Keeps your shortcut ready from the moment you log in.</div>
                </div>
                <Toggle
                  checked={settings.launchAtLogin}
                  onChange={(v) => handleSaveSettings({ launchAtLogin: v })}
                  label="Launch at Windows sign-in"
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[13px] font-medium">Start minimized to the tray</div>
                  <div className="text-[12px] text-muted">No window on startup; open BetterWispr from the tray icon.</div>
                </div>
                <Toggle
                  checked={settings.launchMinimized}
                  onChange={(v) => handleSaveSettings({ launchMinimized: v })}
                  label="Start minimized"
                />
              </div>
            </section>

            {/* Audio & Clipboard */}
            <section className="bg-surface border border-line rounded-xl p-5 space-y-4">
              <h2 className="text-[14px] font-semibold">Microphone &amp; Clipboard</h2>
              <div>
                <label className="block text-[12px] text-muted mb-1.5">
                  WASAPI Input Device
                </label>
                <div className="flex items-center gap-2">
                  <Mic className="h-4 w-4 text-muted" />
                  <select
                    value={settings.inputDevice}
                    onChange={(e) => handleSaveSettings({ inputDevice: e.target.value })}
                    className="flex-1 h-9 px-3 rounded-lg bg-canvas border border-line text-[13px]"
                  >
                    <option value="default">System Default Microphone</option>
                    {devices.map((d) => (
                      <option key={d.name} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-center justify-between pt-1">
                <div>
                  <div className="text-[13px] font-medium">Restore previous clipboard after paste</div>
                  <div className="text-[12px] text-muted">
                    Backs up your clipboard, pastes via Ctrl + V, then puts your previous clipboard back.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.restoreClipboard}
                  onChange={(e) => handleSaveSettings({ restoreClipboard: e.target.checked })}
                  className="h-4 w-4 accent-ink"
                />
              </label>
            </section>

            <PrivacySection settings={settings} save={handleSaveSettings} onImported={refreshAll} />

            {/* Optional BYOK Cloud Fallback */}
            <section className="bg-surface border border-line rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-[14px] font-semibold">BYOK Cloud Fallback (Optional)</h2>
                  <p className="text-[12px] text-muted">
                    Off by default. Optionally route audio to Sarvam AI, Smallest AI, or an OpenAI-compatible API.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.byok.enabled}
                  onChange={(e) =>
                    handleSaveSettings({
                      byok: { ...settings.byok, enabled: e.target.checked },
                    })
                  }
                  className="h-4 w-4 accent-ink"
                />
              </div>

              {settings.byok.enabled && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11.5px] text-muted mb-1">Provider</label>
                    <select
                      value={settings.byok.provider}
                      onChange={(e) => {
                        const provider = e.target.value as AppSettings["byok"]["provider"];
                        const endpoint =
                          provider === "sarvam"
                            ? "https://api.sarvam.ai/speech-to-text"
                            : provider === "smallest"
                              ? "https://waves-api.smallest.ai/api/v1/lightning/transcribe"
                              : "https://api.openai.com/v1/audio/transcriptions";
                        handleSaveSettings({
                          byok: { ...settings.byok, provider, endpoint },
                        });
                      }}
                      className="w-full h-9 px-3 rounded-lg bg-canvas border border-line text-[13px]"
                    >
                      <option value="openai">OpenAI-Compatible</option>
                      <option value="sarvam">Sarvam AI</option>
                      <option value="smallest">Smallest AI</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11.5px] text-muted mb-1">Model</label>
                    <input
                      value={settings.byok.model}
                      onChange={(e) =>
                        handleSaveSettings({ byok: { ...settings.byok, model: e.target.value } })
                      }
                      className="w-full h-9 px-3 rounded-lg bg-canvas border border-line font-mono-code text-[12px]"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[11.5px] text-muted mb-1">Endpoint URL</label>
                    <input
                      value={settings.byok.endpoint}
                      onChange={(e) =>
                        handleSaveSettings({ byok: { ...settings.byok, endpoint: e.target.value } })
                      }
                      className="w-full h-9 px-3 rounded-lg bg-canvas border border-line font-mono-code text-[12px]"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[11.5px] text-muted mb-1">API Key</label>
                    <input
                      type="password"
                      value={settings.byok.apiKey}
                      onChange={(e) =>
                        handleSaveSettings({ byok: { ...settings.byok, apiKey: e.target.value } })
                      }
                      placeholder="sk-..."
                      className="w-full h-9 px-3 rounded-lg bg-canvas border border-line font-mono-code text-[12px]"
                    />
                  </div>
                </div>
              )}
            </section>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={onRestartOnboarding}
                className="text-[12.5px] text-muted hover:text-ink underline underline-offset-4"
              >
                Re-run the welcome setup
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
