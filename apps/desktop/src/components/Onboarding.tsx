import { useEffect, useRef, useState } from "react";
import { AlertTriangle, ArrowLeft, ArrowRight, Check, Cloud, Download, Mic, Sparkles } from "lucide-react";
import { api, isTauriRuntime, listenEvent, type DictationStatusPayload } from "../tauriApi";
import type {
  AppSettings,
  AudioDeviceInfo,
  CleanupMode,
  DownloadProgressEvent,
  ModelDescriptor,
  RmsPayload,
} from "../types";
import { formatShortcut } from "../customization";
import { lookFromSettings } from "./Capsule";
import { CatMark } from "./CatMark";
import { AppThemePicker, AppearancePicker, Field, OverlayPreview, ShortcutRecorder, Toggle } from "./Customize";
import { applyAppTheme } from "../theme";

interface OnboardingProps {
  settings: AppSettings;
  models: ModelDescriptor[];
  onComplete: (updated: AppSettings) => void;
  onModelsChanged: (models: ModelDescriptor[]) => void;
}

const STEPS = ["Welcome", "Microphone", "Speech engine", "Shortcut", "Look", "Writing style", "Try it"] as const;
type StepIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Background model downloads, owned by the wizard so they keep going while the user moves on. */
interface Downloads {
  progress: Record<string, number>;
  errors: Record<string, string>;
  start: (id: string) => void;
}

const SAMPLE_SPEECH = "um so i i think we should uh ship the new build comma right after lunch question mark scratch that after the standup period";

export function Onboarding({ settings, models, onComplete, onModelsChanged }: OnboardingProps) {
  const [step, setStep] = useState<StepIndex>(0);
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const patch = (p: Partial<AppSettings>) => setDraft((d) => ({ ...d, ...p }));

  // ---- model downloads (live across steps)
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [dlErrors, setDlErrors] = useState<Record<string, string>>({});
  const autoStarted = useRef(false);

  useEffect(() => {
    let unlisten: (() => void) | undefined;
    let cancelled = false;
    listenEvent<DownloadProgressEvent>("models://download-progress", (ev) =>
      setProgress((p) => (ev.modelId in p ? { ...p, [ev.modelId]: Math.max(1, Math.round(ev.percent)) } : p)),
    ).then((fn) => (cancelled ? fn() : (unlisten = fn)));
    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, []);

  function startDownload(id: string) {
    if (id in progress) return;
    setProgress((p) => ({ ...p, [id]: 1 }));
    setDlErrors((e) => ({ ...e, [id]: "" }));
    // Pick it straight away so the choice sticks even if the user moves on mid-download.
    setDraft((d) => ({ ...d, activeModelId: id, byok: { ...d.byok, enabled: false } }));
    api
      .downloadModel(id, (ev) => setProgress((p) => ({ ...p, [id]: Math.max(1, Math.round(ev.percent)) })))
      .catch((err) => setDlErrors((e) => ({ ...e, [id]: String(err) })))
      .finally(async () => {
        setProgress((p) => {
          const rest = { ...p };
          delete rest[id];
          return rest;
        });
        onModelsChanged(await api.listModels());
      });
  }
  const downloads: Downloads = { progress, errors: dlErrors, start: startDownload };

  // On reaching the engine step with nothing installed, fetch the recommended engine right away.
  useEffect(() => {
    if (step !== 2 || autoStarted.current || draft.byok.enabled) return;
    if (models.some((m) => m.installed)) return;
    const rec = models.find((m) => m.recommended) ?? models[0];
    if (!rec) return;
    autoStarted.current = true;
    startDownload(rec.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, models]);

  const activeModel = models.find((m) => m.id === draft.activeModelId);
  const engineReady = draft.byok.enabled ? Boolean(draft.byok.apiKey.trim()) : Boolean(activeModel?.installed);
  const enginePct = progress[draft.activeModelId];

  // Enter moves forward, unless the user is typing or recording a shortcut.
  const nextRef = useRef<() => void>(() => {});
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.defaultPrevented || e.isComposing) return;
      const el = document.activeElement as HTMLElement | null;
      if (el && (el.tagName === "TEXTAREA" || el.tagName === "INPUT" || el.tagName === "SELECT" || el.tagName === "BUTTON")) return;
      e.preventDefault();
      nextRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Preview the chosen app theme immediately while setting up.
  useEffect(() => applyAppTheme(draft.appTheme ?? "system"), [draft.appTheme]);

  /** Persist the draft so the real hotkey/overlay update live; stays on the step on failure. */
  async function persist(extra: Partial<AppSettings> = {}): Promise<AppSettings | null> {
    setSaving(true);
    try {
      const saved = await api.updateSettings({ ...draft, ...extra });
      setDraft(saved);
      setError(null);
      return saved;
    } catch (err) {
      setError(String(err));
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function next() {
    if (saving) return;
    if (step === STEPS.length - 1) {
      const saved = await persist({ onboardingCompleted: true });
      if (saved) onComplete(saved);
      return;
    }
    if (step > 0 && !(await persist())) return;
    setStep((s) => (s + 1) as StepIndex);
  }

  nextRef.current = next;

  async function skipAll() {
    const saved = await persist({ onboardingCompleted: true });
    if (saved) onComplete(saved);
  }

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
      <div className="w-full max-w-[660px] bg-surface border border-line rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
        {/* header */}
        <div className="flex items-center justify-between px-8 pt-7">
          <div className="flex items-center gap-2.5">
            <CatMark size={28} />
            <span className="text-[15px] font-semibold tracking-tight text-ink">BetterWispr</span>
          </div>
          <span className="font-mono-code text-[11px] text-muted">
            {String(step + 1).padStart(2, "0")} / {String(STEPS.length).padStart(2, "0")} · {STEPS[step]}
          </span>
        </div>
        <div className="mx-8 mt-4 flex gap-1" aria-hidden>
          {STEPS.map((_, i) => (
            <span
              key={i}
              className="h-1 flex-1 rounded-full transition-colors duration-300"
              style={{ backgroundColor: i <= step ? "var(--color-ink)" : "var(--color-line)" }}
            />
          ))}
        </div>

        <div key={step} className="onb-step onb-scroll px-8 pt-6 pb-6 h-[min(470px,calc(100vh-210px))] min-h-[300px] overflow-y-auto">
          {step === 0 && <WelcomeStep accent={draft.accentColor} />}
          {step === 1 && <MicStep device={draft.inputDevice} onDevice={(inputDevice) => patch({ inputDevice })} />}
          {step === 2 && <ModelStep draft={draft} models={models} patch={patch} downloads={downloads} />}
          {step === 3 && <ShortcutStep draft={draft} patch={patch} />}
          {step === 4 && <LookStep draft={draft} patch={patch} />}
          {step === 5 && <WritingStep draft={draft} patch={patch} />}
          {step === 6 && <TryStep draft={draft} engineReady={engineReady} enginePct={enginePct} engineName={activeModel?.name} />}
        </div>

        {error && (
          <div className="mx-8 mb-2 text-[12.5px] text-danger bg-danger-bg border border-danger-line rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        {/* footer nav */}
        <div className="flex items-center justify-between px-8 py-5 border-t border-subtle">
          {step === 0 ? (
            <button type="button" onClick={skipAll} className="text-[13px] text-muted hover:text-ink">
              Skip setup, use defaults
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setError(null);
                setStep((s) => (s - 1) as StepIndex);
              }}
              className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
          )}
          {step !== 2 && enginePct !== undefined && (
            <span className="inline-flex items-center gap-2 font-mono-code text-[11px] text-muted" aria-live="polite">
              <span className="h-1 w-16 rounded-full bg-line overflow-hidden">
                <span className="block h-full bg-ink transition-all" style={{ width: `${enginePct}%` }} />
              </span>
              Engine {enginePct}%
            </span>
          )}
          <button
            type="button"
            onClick={next}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-ink text-on-ink text-[13.5px] font-medium hover:bg-ink-hover disabled:opacity-60"
          >
            {step === 0 ? "Let's set it up" : step === STEPS.length - 1 ? "Finish & open BetterWispr" : "Continue"}
            {step === STEPS.length - 1 ? <Check className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}

type StepProps = { draft: AppSettings; patch: (p: Partial<AppSettings>) => void };

function StepTitle({ title, sub }: { title: React.ReactNode; sub: string }) {
  return (
    <div className="mb-5">
      <h1 className="font-display text-[30px] leading-[1.1] text-ink">{title}</h1>
      <p className="text-[14px] text-muted mt-2 max-w-[520px]">{sub}</p>
    </div>
  );
}

// ------------------------------------------------------------------ 0. welcome

function WelcomeStep({ accent }: { accent: string }) {
  return (
    <div>
      <div className="mb-5">
        <CatMark size={56} />
      </div>
      <StepTitle
        title="Talk instead of type, anywhere on Windows."
        sub="Hold a shortcut, speak, let go. Your words are transcribed on this PC and pasted into whatever app you're in. Setup takes about a minute."
      />
      <ul className="grid grid-cols-2 gap-2.5">
        {[
          ["Private by default", "Speech never leaves your computer."],
          ["Works everywhere", "Email, chat, docs, code editors."],
          ["Your shortcut", "Any key combo you like."],
          ["Your voice", "Pick how much cleanup you want."],
        ].map(([t, d]) => (
          <li key={t} className="p-3.5 rounded-xl border border-line bg-canvas">
            <div className="flex items-center gap-2 text-[13px] font-medium text-ink">
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accent }} />
              {t}
            </div>
            <div className="text-[12px] text-muted mt-0.5">{d}</div>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-[12px] text-faint">Press Enter to continue.</p>
    </div>
  );
}

// ------------------------------------------------------------------ 1. microphone

function MicStep({ device, onDevice }: { device: string; onDevice: (d: string) => void }) {
  const [devices, setDevices] = useState<AudioDeviceInfo[]>([]);
  const [active, setActive] = useState(true);
  const [bars, setBars] = useState<number[]>(Array(24).fill(0.1));
  const [peak, setPeak] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);

  useEffect(() => {
    api.listInputDevices().then(setDevices);
  }, []);

  useEffect(() => {
    if (!active) {
      setBars(Array(24).fill(0.1));
      return;
    }
    const push = (level: number) => {
      setPeak((p) => Math.max(p, level));
      setBars((prev) => [...prev.slice(1), Math.max(0.08, level)]);
    };
    if (!isTauriRuntime()) {
      const t = window.setInterval(() => push(Math.abs(Math.sin(Date.now() / 210)) * 0.9), 70);
      return () => window.clearInterval(t);
    }
    let unlisten: (() => void) | undefined;
    let cancelled = false;
    setMicError(null);
    listenEvent<RmsPayload>("mictest://rms", (p) => {
      if (p.bars?.length) push(Math.max(...p.bars));
    }).then((fn) => {
      if (cancelled) fn();
      else unlisten = fn;
    });
    api.startMicTest(device).catch((err) => {
      setMicError(String(err));
      setActive(false);
    });
    return () => {
      cancelled = true;
      unlisten?.();
      api.stopMicTest();
    };
  }, [active, device]);

  const heard = peak > 0.35;

  return (
    <div>
      <StepTitle title="Which microphone?" sub="We're listening already: say a few words and watch the bars move. Audio stays on this PC." />
      <Field label="Input device">
        <select
          value={device}
          onChange={(e) => {
            setPeak(0);
            onDevice(e.target.value);
          }}
          className="w-full h-10 px-3 rounded-lg bg-canvas border border-line text-[13.5px] focus:outline-none focus:border-ink"
        >
          <option value="default">System default microphone</option>
          {devices.map((d) => (
            <option key={d.name} value={d.name}>
              {d.name} {d.isDefault ? "(Default)" : ""}
            </option>
          ))}
        </select>
      </Field>

      <div className="mt-4 p-4 rounded-xl bg-canvas border border-line">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              setPeak(0);
              setActive((v) => !v);
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-[13px] font-medium border transition-colors ${
              active ? "bg-ink text-on-ink border-ink" : "bg-surface text-ink border-line hover:border-ink"
            }`}
          >
            <Mic className="h-3.5 w-3.5" />
            {active ? "Pause test" : "Test microphone"}
          </button>
          <div className="flex items-end gap-[3px] h-9 flex-1 justify-end">
            {bars.map((b, i) => (
              <span
                key={i}
                className="w-[4px] rounded-full transition-[height] duration-75"
                style={{ height: `${Math.round(6 + b * 30)}px`, backgroundColor: active ? "var(--color-ink)" : "var(--color-line-strong)", opacity: 0.35 + b * 0.65 }}
              />
            ))}
          </div>
        </div>
        <div className="mt-3 text-[12.5px]">
          {!active && !heard && <span className="text-muted">Test paused. Click Test microphone to listen again.</span>}
          {active && !heard && <span className="text-muted">Listening… say “testing, one two three”.</span>}
          {heard && (
            <span className="inline-flex items-center gap-1.5 text-success font-medium">
              <Check className="h-3.5 w-3.5" /> Sounds great, we can hear you.
            </span>
          )}
        </div>
      </div>
      {micError && <p className="mt-3 text-[12.5px] text-danger">{micError}</p>}
    </div>
  );
}

// ------------------------------------------------------------------ 2. speech engine

function ModelStep({ draft, models, patch, downloads }: StepProps & { models: ModelDescriptor[]; downloads: Downloads }) {
  const { progress, errors } = downloads;
  const download = downloads.start;
  const anyDownloading = Object.keys(progress).length > 0;

  const byok = draft.byok.enabled;
  const choose = (id: string) => patch({ activeModelId: id, byok: { ...draft.byok, enabled: false } });

  return (
    <div>
      <StepTitle
        title="Choose a speech engine"
        sub={
          anyDownloading
            ? "Downloading now. Keep going; it finishes in the background and you can try it on the last step."
            : "Engines run fully offline on your PC. You can switch any time under Models."
        }
      />
      <div className="space-y-2.5">
        {models.map((m) => {
          const selected = !byok && draft.activeModelId === m.id;
          const pct = progress[m.id];
          return (
            <div key={m.id} className={`p-4 rounded-xl border transition-colors ${selected ? "border-ink bg-canvas" : "border-line"}`}>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-semibold text-ink">{m.name}</span>
                    {m.recommended && (
                      <span className="font-mono-code text-[10px] px-1.5 py-0.5 rounded bg-surface border border-line">Recommended</span>
                    )}
                  </div>
                  <p className="text-[12.5px] text-muted mt-0.5">{m.description}</p>
                  <p className="font-mono-code text-[11px] text-faint mt-1.5">
                    {m.diskSizeMb} MB · {m.languages} · {m.streamingPartials ? "live captions" : "fast batch"}
                  </p>
                </div>
                <div className="shrink-0">
                  {pct !== undefined ? (
                    <div className="w-[120px]">
                      <div className="text-right font-mono-code text-[11px] text-muted mb-1">{pct}%</div>
                      <div className="h-1.5 rounded-full bg-line overflow-hidden">
                        <div className="h-full bg-ink transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  ) : m.installed ? (
                    selected ? (
                      <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-ink">
                        <Check className="h-3.5 w-3.5" /> Selected
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => choose(m.id)}
                        className="px-3 py-1.5 rounded-lg border border-line text-[12.5px] font-medium hover:border-ink"
                      >
                        Use this
                      </button>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={() => download(m.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink text-on-ink text-[12.5px] font-medium hover:bg-ink-hover"
                    >
                      <Download className="h-3.5 w-3.5" /> Download
                    </button>
                  )}
                </div>
              </div>
              {m.installed && m.runtimeReady === false && (
                <p className="mt-2.5 flex items-start gap-1.5 text-[12px] text-warn">
                  <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                  The speech runtime for this engine is missing from this install. Reinstall BetterWispr to restore it.
                </p>
              )}
              {errors[m.id] && <p className="mt-2 text-[12px] text-danger">Download failed: {errors[m.id]}</p>}
            </div>
          );
        })}

        <div className={`p-4 rounded-xl border ${byok ? "border-ink bg-canvas" : "border-dashed border-line-strong"}`}>
          <div className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-2.5">
              <Cloud className="h-4 w-4 text-muted" />
              <span>
                <span className="block text-[13.5px] font-medium text-ink">Use my own cloud API key instead</span>
                <span className="block text-[12px] text-muted">OpenAI-compatible, Sarvam AI or Smallest AI. Audio is sent to that provider.</span>
              </span>
            </span>
            <Toggle checked={byok} onChange={(v) => patch({ byok: { ...draft.byok, enabled: v } })} label="Use cloud API key" />
          </div>
          {byok && (
            <div className="grid grid-cols-2 gap-3 mt-3.5">
              <Field label="Provider">
                <select
                  value={draft.byok.provider}
                  onChange={(e) => {
                    const provider = e.target.value as AppSettings["byok"]["provider"];
                    const endpoint =
                      provider === "sarvam"
                        ? "https://api.sarvam.ai/speech-to-text"
                        : provider === "smallest"
                          ? "https://waves-api.smallest.ai/api/v1/lightning/transcribe"
                          : "https://api.openai.com/v1/audio/transcriptions";
                    patch({ byok: { ...draft.byok, provider, endpoint } });
                  }}
                  className="w-full h-9 px-3 rounded-lg bg-surface border border-line text-[13px]"
                >
                  <option value="openai">OpenAI-compatible</option>
                  <option value="sarvam">Sarvam AI</option>
                  <option value="smallest">Smallest AI</option>
                </select>
              </Field>
              <Field label="API key">
                <input
                  type="password"
                  value={draft.byok.apiKey}
                  onChange={(e) => patch({ byok: { ...draft.byok, apiKey: e.target.value } })}
                  placeholder="Paste your key"
                  className="w-full h-9 px-3 rounded-lg bg-surface border border-line font-mono-code text-[12px]"
                />
              </Field>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ 3. shortcut

function ShortcutStep({ draft, patch }: StepProps) {
  const prefs: { key: "launchAtLogin" | "soundCues" | "cancelWithEscape"; title: string }[] = [
    { key: "launchAtLogin", title: "Start with Windows so the shortcut is always ready" },
    { key: "soundCues", title: "Soft chime when recording starts and stops" },
    { key: "cancelWithEscape", title: "Esc cancels a dictation without pasting" },
  ];
  return (
    <div>
      <StepTitle title="Pick your shortcut" sub="Click the box and press any combination, or choose one of the suggestions." />
      <div className="space-y-5">
        <Field label="Dictation shortcut">
          <ShortcutRecorder value={draft.shortcut} onChange={(shortcut) => patch({ shortcut })} />
        </Field>
        <Field label="How should it work?">
          <div className="grid grid-cols-2 gap-2.5">
            {(
              [
                { id: "hold_to_talk", title: "Hold to talk", desc: "Hold while speaking, release to paste. Walkie-talkie style." },
                { id: "press_to_toggle", title: "Press to toggle", desc: "Press once to start, press again to stop. Good for long thoughts." },
              ] as const
            ).map((o) => (
              <button
                key={o.id}
                type="button"
                aria-pressed={draft.triggerMode === o.id}
                onClick={() => patch({ triggerMode: o.id })}
                className={`text-left p-3.5 rounded-xl border transition-colors ${
                  draft.triggerMode === o.id ? "border-ink bg-canvas" : "border-line hover:border-line-strong"
                }`}
              >
                <div className="text-[13px] font-medium text-ink">{o.title}</div>
                <div className="text-[12px] text-muted mt-0.5 leading-snug">{o.desc}</div>
              </button>
            ))}
          </div>
        </Field>
        <div className="divide-y divide-subtle border border-line rounded-xl">
          {prefs.map((r) => (
            <div key={r.key} className="flex items-center justify-between gap-4 px-4 py-3">
              <span className="text-[13px] text-ink">{r.title}</span>
              <Toggle checked={draft[r.key]} onChange={(v) => patch({ [r.key]: v })} label={r.title} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ 4. look

function LookStep({ draft, patch }: StepProps) {
  const look = lookFromSettings(draft);
  return (
    <div>
      <StepTitle title="Make it yours" sub="Choose where the indicator lives, its color, and a little buddy to keep you company." />
      <div className="mb-4">
        <Field label="App theme">
          <AppThemePicker value={draft.appTheme} onChange={(appTheme) => patch({ appTheme })} />
        </Field>
      </div>
      <OverlayPreview look={look} shortcut={draft.shortcut} compact />
      <div className="mt-5">
        <AppearancePicker look={look} onChange={(p) => patch(p)} />
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ 5. writing style

function WritingStep({ draft, patch }: StepProps) {
  const [raw, setRaw] = useState(SAMPLE_SPEECH);
  const [clean, setClean] = useState("");

  useEffect(() => {
    let alive = true;
    const t = window.setTimeout(() => {
      api
        .testCleanup(raw, draft.cleanupMode, "work")
        .then((r) => alive && setClean(r.cleanedText))
        .catch(() => alive && setClean(""));
    }, 250);
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
  }, [raw, draft.cleanupMode]);

  return (
    <div>
      <StepTitle title="How polished should it be?" sub="BetterWispr can tidy up your speech before pasting it. Try the levels below." />
      <div className="grid grid-cols-3 gap-2.5">
        {(
          [
            { id: "none", title: "Exact", desc: "Word for word, as spoken." },
            { id: "light", title: "Tidy", desc: "Removes ums and repeats; handles “comma”, “scratch that”." },
            { id: "medium", title: "Polished", desc: "Rewrites with a local Ollama model, if installed." },
          ] as { id: CleanupMode; title: string; desc: string }[]
        ).map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={draft.cleanupMode === o.id}
            onClick={() => patch({ cleanupMode: o.id })}
            className={`text-left p-3 rounded-xl border transition-colors ${
              draft.cleanupMode === o.id ? "border-ink bg-canvas" : "border-line hover:border-line-strong"
            }`}
          >
            <div className="text-[13px] font-medium text-ink">{o.title}</div>
            <div className="text-[11.5px] text-muted mt-0.5 leading-snug">{o.desc}</div>
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-2.5">
        <Field label="What you said">
          <textarea
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            rows={2}
            className="w-full p-3 rounded-xl bg-canvas border border-line text-[13px] text-muted focus:outline-none focus:border-ink resize-none"
          />
        </Field>
        <Field label="What gets pasted">
          <div className="min-h-[52px] p-3 rounded-xl bg-surface border border-ink/15 text-[13.5px] text-ink flex items-start gap-2">
            <Sparkles className="h-3.5 w-3.5 mt-0.5 shrink-0 text-faint" />
            <span>{clean || "…"}</span>
          </div>
        </Field>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ 7. try it

function TryStep({
  draft,
  engineReady,
  enginePct,
  engineName,
}: {
  draft: AppSettings;
  engineReady: boolean;
  enginePct?: number;
  engineName?: string;
}) {
  const [text, setText] = useState("");
  const [phase, setPhase] = useState<DictationStatusPayload["phase"]>("idle");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const shortcut = formatShortcut(draft.shortcut);
  const hold = draft.triggerMode === "hold_to_talk";

  useEffect(() => {
    areaRef.current?.focus();
    let unlisten: (() => void) | undefined;
    listenEvent<DictationStatusPayload>("dictation://status", (p) => {
      setPhase(p.phase);
      setStatusMsg(p.message ?? null);
    }).then((fn) => (unlisten = fn));
    return () => unlisten?.();
  }, []);

  async function simulate() {
    setPhase("listening");
    await new Promise((r) => setTimeout(r, 900));
    setPhase("transcribing");
    const res = await api.testCleanup(
      "um hi everyone i i just set up better whisper and it works great exclamation mark",
      draft.cleanupMode,
      "casual",
    );
    await new Promise((r) => setTimeout(r, 500));
    setText((t) => (t ? `${t} ` : "") + res.cleanedText);
    setPhase("pasted");
  }

  const statusLabel: Record<DictationStatusPayload["phase"], string> = {
    idle: "Waiting for you",
    listening: "Listening…",
    transcribing: "Transcribing…",
    pasted: "Pasted! You're all set.",
    copied: "Copied to clipboard",
    error: statusMsg || "Something went wrong",
  };
  const petAnim =
    phase === "listening" ? "pet-listen" : phase === "transcribing" ? "pet-think" : phase === "pasted" ? "pet-happy" : phase === "error" ? "pet-sad" : "pet-idle";

  return (
    <div>
      <StepTitle
        title={
          <>
            {hold ? "Hold" : "Press"}{" "}
            <span className="font-mono-code text-[22px] px-2 py-0.5 rounded-md bg-canvas border border-line align-middle">{shortcut}</span>{" "}
            and say hi
          </>
        }
        sub={
          hold
            ? "Click in the box, hold your shortcut, say a sentence, then let go. Your words land right here, just like in any other app."
            : "Click in the box, press your shortcut, say a sentence, then press it again. Your words land right here."
        }
      />
      {!engineReady && (
        <div className="mb-3 p-3 rounded-xl border border-line bg-canvas text-[12.5px] text-muted flex items-center gap-3" aria-live="polite">
          {enginePct !== undefined ? (
            <>
              <span className="flex-1">
                Finishing the download of {engineName ?? "your speech engine"}. Dictation works as soon as it reaches 100%.
              </span>
              <span className="h-1.5 w-24 rounded-full bg-line overflow-hidden">
                <span className="block h-full bg-ink transition-all" style={{ width: `${enginePct}%` }} />
              </span>
              <span className="font-mono-code text-[11px]">{enginePct}%</span>
            </>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-warn">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              {draft.byok.enabled
                ? "Add your API key on the Speech engine step, or dictation can't start."
                : "No speech engine is downloaded yet. Go back to Speech engine and download one."}
            </span>
          )}
        </div>
      )}
      <textarea
        ref={areaRef}
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={4}
        placeholder="Your dictation will appear here…"
        className="w-full p-3.5 rounded-xl bg-canvas border border-line text-[14px] text-ink focus:outline-none focus:border-ink resize-none"
      />
      <div className="mt-3 flex items-center justify-between">
        <span
          className={`inline-flex items-center gap-2 text-[12.5px] ${
            phase === "error" ? "text-danger" : phase === "pasted" ? "text-success font-medium" : "text-muted"
          }`}
        >
          <span className={`text-[16px] leading-none pet ${petAnim}`}>{draft.pet || "•"}</span>
          {statusLabel[phase]}
        </span>
        {!isTauriRuntime() && (
          <button type="button" onClick={simulate} className="text-[12.5px] underline underline-offset-4 text-muted hover:text-ink">
            Simulate a dictation
          </button>
        )}
      </div>
      <div className="mt-6">
        <div className="text-[12px] font-medium text-ink-soft mb-2">Handy things to say</div>
        <div className="flex flex-wrap gap-1.5">
          {["“comma”, “period”, “question mark”", "“new line” / “new paragraph”", "“scratch that” undoes the last bit"].map((t) => (
            <span key={t} className="px-2.5 py-1 rounded-full bg-subtle text-[12px] text-ink-soft">
              {t}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
