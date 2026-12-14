import { useEffect, useRef, useState } from "react";
import { Download, Mic, Plus, Trash2, Upload, Volume2 } from "lucide-react";
import { api, listenEvent } from "../tauriApi";
import type { AppBehavior, AppSettings, WakeStatus } from "../types";
import { Segmented, ShortcutRecorder, Toggle } from "./Customize";

type Save = (patch: Partial<AppSettings>) => void | Promise<void>;

const card = "bg-surface border border-line rounded-xl p-5 space-y-4";
const select =
  "h-9 px-3 rounded-lg bg-canvas border border-line text-[13px] focus:outline-none focus:border-ink";

function Row({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-6">
      <div className="min-w-0">
        <div className="text-[13px] font-medium">{title}</div>
        {desc && <div className="text-[12px] text-muted">{desc}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Slider({
  value,
  min,
  max,
  step,
  onChange,
  format,
  label,
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format: (v: number) => string;
  label: string;
}) {
  // Local state while dragging, so we only save on release.
  const [draft, setDraft] = useState<number | null>(null);
  const shown = draft ?? value;
  const commit = () => {
    if (draft !== null && draft !== value) onChange(draft);
    setDraft(null);
  };
  return (
    <div className="flex items-center gap-3 w-[260px]">
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={shown}
        onChange={(e) => setDraft(Number(e.target.value))}
        onPointerUp={commit}
        onKeyUp={commit}
        onBlur={commit}
        className="flex-1 accent-ink"
      />
      <span className="w-[72px] text-right font-mono-code text-[11.5px] text-ink-soft tabular-nums">{format(shown)}</span>
    </div>
  );
}

// ------------------------------------------------------------------ Shortcut extras

export function ShortcutExtras({ settings, save }: { settings: AppSettings; save: Save }) {
  return (
    <>
      <Row title="Esc cancels a dictation" desc="Throws the recording away without pasting anything.">
        <Toggle checked={settings.cancelWithEscape} onChange={(v) => save({ cancelWithEscape: v })} label="Esc cancels" />
      </Row>
      <div className="pt-1">
        <div className="text-[13px] font-medium">Paste last dictation again</div>
        <div className="text-[12px] text-muted mb-2">
          A second shortcut that re-pastes your most recent text, handy when it landed in the wrong window.
        </div>
        <ShortcutRecorder
          value={settings.pasteLastShortcut}
          onChange={(pasteLastShortcut) => save({ pasteLastShortcut })}
          suggestions={["Alt+Shift+KeyV", "Control+Alt+KeyV", "F9"]}
          allowClear
        />
      </div>
    </>
  );
}

// ------------------------------------------------------------------ Wake word

const WAKE_SUGGESTIONS = ["Hey Wispr", "Hey Computer", "Okay Wispr", "Start dictation"];
const SENSITIVITY_LABELS = ["Strict", "Careful", "Balanced", "Eager", "Max"];

export function WakeWordSection({ settings, save }: { settings: AppSettings; save: Save }) {
  const [phrase, setPhrase] = useState(settings.wakeWord);
  const [status, setStatus] = useState<WakeStatus | null>(null);
  const [heard, setHeard] = useState(false);
  const heardTimer = useRef<number | undefined>(undefined);

  useEffect(() => setPhrase(settings.wakeWord), [settings.wakeWord]);

  // Re-read after a change (the listener also reports itself via wake://status once it's up).
  useEffect(() => {
    const t = window.setTimeout(() => api.getWakeStatus().then(setStatus).catch(() => {}), 400);
    return () => window.clearTimeout(t);
  }, [settings.wakeWordEnabled, settings.wakeWord, settings.wakeWordSensitivity]);

  useEffect(() => {
    let alive = true;
    const offs: (() => void)[] = [];
    api.getWakeStatus().then((s) => alive && setStatus(s));
    listenEvent<WakeStatus>("wake://status", (s) => setStatus(s)).then((off) => (alive ? offs.push(off) : off()));
    listenEvent<null>("wake://detected", () => {
      setHeard(true);
      window.clearTimeout(heardTimer.current);
      heardTimer.current = window.setTimeout(() => setHeard(false), 2500);
    }).then((off) => (alive ? offs.push(off) : off()));
    return () => {
      alive = false;
      offs.forEach((off) => off());
      window.clearTimeout(heardTimer.current);
    };
  }, []);

  const commitPhrase = (value = phrase) => {
    const clean = value.replace(/\s+/g, " ").trim();
    if (clean && clean !== settings.wakeWord) save({ wakeWord: clean });
    else setPhrase(settings.wakeWord);
  };

  const on = settings.wakeWordEnabled;
  const shown = status && status.phrase === settings.wakeWord ? status : null;

  return (
    <section className={card}>
      <div className="flex items-center justify-between gap-6">
        <div className="min-w-0">
          <h2 className="text-[14px] font-semibold">Wake word</h2>
          <p className="text-[12px] text-muted">
            Say your phrase, then talk. Dictation starts hands-free and stops when you pause. Runs on this PC; nothing is recorded or uploaded.
          </p>
        </div>
        <Toggle checked={on} onChange={(v) => save({ wakeWordEnabled: v })} label="Wake word" />
      </div>

      <div className={on ? "space-y-4" : "space-y-4 opacity-50 pointer-events-none"} aria-disabled={!on}>
        <div>
          <label htmlFor="wake-phrase" className="text-[13px] font-medium">
            Your wake phrase
          </label>
          <div className="text-[12px] text-muted mb-2">Any English words. Two or three words work best, like “Hey Wispr”.</div>
          <input
            id="wake-phrase"
            value={phrase}
            maxLength={60}
            onChange={(e) => setPhrase(e.target.value)}
            onBlur={() => commitPhrase()}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
              if (e.key === "Escape") setPhrase(settings.wakeWord);
            }}
            className={`${select} w-full max-w-[340px]`}
            placeholder="Hey Wispr"
          />
          <div className="flex flex-wrap gap-1.5 mt-2">
            {WAKE_SUGGESTIONS.map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => {
                  setPhrase(w);
                  commitPhrase(w);
                }}
                className={`px-2.5 py-1 rounded-full text-[12px] border transition-colors ${
                  settings.wakeWord === w ? "border-ink text-ink" : "border-line text-ink-soft hover:border-ink"
                }`}
              >
                {w}
              </button>
            ))}
          </div>
        </div>

        <Row title="Sensitivity" desc="Turn it up if it misses you; down if it starts on its own.">
          <Slider
            value={settings.wakeWordSensitivity}
            min={1}
            max={5}
            step={1}
            onChange={(v) => save({ wakeWordSensitivity: v })}
            format={(v) => SENSITIVITY_LABELS[v - 1] ?? String(v)}
            label="Wake word sensitivity"
          />
        </Row>

        <Row
          title="Send to the DeskWidgets notch"
          desc="If DeskWidgets is running, what you say after the wake word goes to its notch: “Ask Codex to fix the build”, “Add task ship v1 tomorrow”, “Start a 50 minute focus”. Otherwise it's pasted as usual."
        >
          <Toggle checked={settings.wakeToNotch} onChange={(v) => save({ wakeToNotch: v })} label="Send to the DeskWidgets notch" />
        </Row>

        <div className="flex items-start gap-2 text-[12.5px]" aria-live="polite">
          {heard ? (
            <span className="inline-flex items-center gap-1.5 text-success font-medium">
              <Mic className="h-3.5 w-3.5" /> Heard “{settings.wakeWord}”. Go ahead and talk.
            </span>
          ) : shown?.error ? (
            <span className="text-danger">{shown.error}</span>
          ) : shown?.active ? (
            <span className="inline-flex items-center gap-1.5 text-ink-soft">
              <span className="h-2 w-2 rounded-full bg-success animate-pulse" /> Listening for “{settings.wakeWord}”
            </span>
          ) : on ? (
            <span className="text-muted">Starting…</span>
          ) : null}
        </div>
        <p className="text-[11.5px] text-faint">
          While this is on, the microphone stays open, so Windows shows its microphone icon. Pause Shortcuts in the tray also pauses the wake word.
        </p>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ Recording & sounds

export function RecordingSection({ settings, save }: { settings: AppSettings; save: Save }) {
  return (
    <section className={card}>
      <h2 className="text-[14px] font-semibold">Recording &amp; Sounds</h2>
      <Row title="Stop when I go quiet" desc="Ends the recording automatically after a pause. Great with Press-to-Toggle.">
        <select
          value={settings.silenceAutoStopMs}
          onChange={(e) => save({ silenceAutoStopMs: Number(e.target.value) })}
          className={`${select} w-[150px]`}
          aria-label="Silence auto-stop"
        >
          <option value={0}>Off</option>
          <option value={1000}>After 1 s</option>
          <option value={1500}>After 1.5 s</option>
          <option value={2000}>After 2 s</option>
          <option value={3000}>After 3 s</option>
          <option value={5000}>After 5 s</option>
        </select>
      </Row>
      <Row title="Longest recording" desc="Stops and transcribes automatically at this length, so a stuck key can't record forever.">
        <select
          value={settings.maxRecordingSecs}
          onChange={(e) => save({ maxRecordingSecs: Number(e.target.value) })}
          className={`${select} w-[150px]`}
          aria-label="Maximum recording length"
        >
          <option value={60}>1 minute</option>
          <option value={120}>2 minutes</option>
          <option value={300}>5 minutes</option>
          <option value={600}>10 minutes</option>
          <option value={1800}>30 minutes</option>
          <option value={0}>No limit</option>
        </select>
      </Row>
      <Row title="Sound cues" desc="A soft chime when recording starts, stops, or is cancelled.">
        <Toggle checked={settings.soundCues} onChange={(v) => save({ soundCues: v })} label="Sound cues" />
      </Row>
      {settings.soundCues && (
        <Row title="Volume">
          <div className="flex items-center gap-2">
            <Slider
              label="Sound cue volume"
              value={settings.soundVolume}
              min={5}
              max={100}
              step={5}
              format={(v) => `${v}%`}
              onChange={(soundVolume) => {
                save({ soundVolume });
                api.playChime(soundVolume).catch(() => {});
              }}
            />
            <button
              type="button"
              onClick={() => api.playChime(settings.soundVolume).catch(() => {})}
              className="h-8 px-2.5 rounded-lg border border-line text-[12px] flex items-center gap-1.5 hover:border-ink"
            >
              <Volume2 className="h-3.5 w-3.5" /> Test
            </button>
          </div>
        </Row>
      )}
    </section>
  );
}

// ------------------------------------------------------------------ Output & language

const LANGUAGES: { code: string; name: string }[] = [
  { code: "auto", name: "Detect automatically" },
  { code: "en", name: "English" },
  { code: "hi", name: "Hindi" },
  { code: "es", name: "Spanish" },
  { code: "fr", name: "French" },
  { code: "de", name: "German" },
  { code: "pt", name: "Portuguese" },
  { code: "it", name: "Italian" },
  { code: "nl", name: "Dutch" },
  { code: "ja", name: "Japanese" },
  { code: "ko", name: "Korean" },
  { code: "zh", name: "Chinese" },
  { code: "ar", name: "Arabic" },
  { code: "ru", name: "Russian" },
  { code: "tr", name: "Turkish" },
  { code: "bn", name: "Bengali" },
  { code: "ta", name: "Tamil" },
  { code: "te", name: "Telugu" },
  { code: "mr", name: "Marathi" },
  { code: "ur", name: "Urdu" },
];

export function OutputSection({ settings, save }: { settings: AppSettings; save: Save }) {
  const multilingual = settings.activeModelId === "whisper-large-v3-turbo";
  return (
    <section className={card}>
      <div>
        <h2 className="text-[14px] font-semibold">Output &amp; Language</h2>
        <p className="text-[12px] text-muted mt-0.5">Small touches applied to every dictation before it's pasted.</p>
      </div>
      <Row title="Add a space after each dictation" desc="So back-to-back sentences don't run together.">
        <Toggle checked={settings.addTrailingSpace} onChange={(v) => save({ addTrailingSpace: v })} label="Trailing space" />
      </Row>
      <Row title="Write numbers as digits" desc={'"twenty five percent" becomes 25%. Single words like "one" stay as words.'}>
        <Toggle checked={settings.numbersAsDigits} onChange={(v) => save({ numbersAsDigits: v })} label="Numbers as digits" />
      </Row>
      <Row title="Voice undo" desc={'Say "scratch that" on its own to delete your last dictation (same app, within 2 minutes). Always on.'}>
        <span className="text-[11.5px] text-muted font-mono-code">"scratch that"</span>
      </Row>
      <Row title="Spoken emoji" desc={'Say "heart emoji" or "thumbs up emoji" to insert ❤️ 👍.'}>
        <Toggle checked={settings.spokenEmoji} onChange={(v) => save({ spokenEmoji: v })} label="Spoken emoji" />
      </Row>
      <div className="border-t border-line pt-4 space-y-4">
        <Row
          title="Spoken language"
          desc={multilingual ? "Whisper Large understands 99 languages." : "Your current model is English-only. Switch to Whisper Large for other languages."}
        >
          <select
            value={settings.language}
            disabled={!multilingual}
            onChange={(e) => save({ language: e.target.value })}
            className={`${select} w-[190px] disabled:opacity-50`}
            aria-label="Spoken language"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.name}
              </option>
            ))}
          </select>
        </Row>
        <Row title="Translate to English" desc="Speak any language, get English text. Whisper Large only.">
          <Toggle
            checked={settings.translateToEnglish && multilingual}
            onChange={(v) => multilingual && save({ translateToEnglish: v })}
            label="Translate to English"
          />
        </Row>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ Per-app rules

const EMPTY_RULE: AppBehavior = { appExe: "", disabled: false, pressEnter: false, typeText: false, skipHistory: false, language: "" };

export function AppRulesSection({ settings, save }: { settings: AppSettings; save: Save }) {
  const [draft, setDraft] = useState("");
  const rules = settings.appBehaviors;

  const update = (i: number, patch: Partial<AppBehavior>) =>
    save({ appBehaviors: rules.map((r, idx) => (idx === i ? { ...r, ...patch } : r)) });

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    let exe = draft.trim().toLowerCase();
    if (!exe) return;
    if (!exe.endsWith(".exe")) exe += ".exe";
    if (rules.some((r) => r.appExe === exe)) {
      setDraft("");
      return;
    }
    // A new rule starts with "Send Enter" so it isn't dropped as a no-op by the backend.
    save({ appBehaviors: [...rules, { ...EMPTY_RULE, appExe: exe, pressEnter: true }] });
    setDraft("");
  };

  const cols: { key: keyof Omit<AppBehavior, "appExe" | "language">; label: string; title: string }[] = [
    { key: "disabled", label: "Off here", title: "Don't dictate in this app at all" },
    { key: "pressEnter", label: "Send Enter", title: "Press Enter after pasting (chat apps)" },
    { key: "typeText", label: "Type it", title: "Type characters instead of pasting (terminals, games, remote desktops)" },
    { key: "skipHistory", label: "No history", title: "Don't save dictations from this app" },
  ];

  return (
    <section className={card}>
      <div>
        <h2 className="text-[14px] font-semibold">Per-app Rules</h2>
        <p className="text-[12px] text-muted mt-0.5">
          Change how dictation behaves in specific apps. Matched by program name, e.g. <span className="font-mono-code">slack.exe</span>.
        </p>
      </div>

      {rules.length > 0 && (
        <div className="border border-line rounded-lg overflow-hidden">
          <div className="grid grid-cols-[1fr_repeat(4,72px)_96px_36px] items-center bg-subtle px-3 h-8 text-[11px] font-medium text-muted">
            <span>App</span>
            {cols.map((c) => (
              <span key={c.key} className="text-center" title={c.title}>
                {c.label}
              </span>
            ))}
            <span className="text-center" title="Spoken language in this app (Whisper Large)">Language</span>
            <span />
          </div>
          {rules.map((r, i) => (
            <div key={r.appExe} className="grid grid-cols-[1fr_repeat(4,72px)_96px_36px] items-center px-3 h-11 border-t border-line">
              <span className="font-mono-code text-[12px] truncate">{r.appExe}</span>
              {cols.map((c) => (
                <span key={c.key} className="flex justify-center">
                  <Toggle
                    checked={r[c.key]}
                    onChange={(v) => update(i, { [c.key]: v } as Partial<AppBehavior>)}
                    label={`${c.title} — ${r.appExe}`}
                  />
                </span>
              ))}
              <select
                value={r.language}
                onChange={(e) => update(i, { language: e.target.value })}
                aria-label={`Language for ${r.appExe}`}
                className="h-7 px-1.5 rounded-md bg-canvas border border-line text-[11.5px] focus:outline-none focus:border-ink"
              >
                <option value="">Default</option>
                {LANGUAGES.filter((l) => l.code !== "auto").map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                aria-label={`Remove rule for ${r.appExe}`}
                onClick={() => save({ appBehaviors: rules.filter((_, idx) => idx !== i) })}
                className="h-7 w-7 rounded-md flex items-center justify-center text-faint hover:text-danger hover:bg-danger-bg"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
      <p className="text-[11.5px] text-faint -mt-1">
        A rule with every switch off and the default language is removed automatically. Languages other than English need Whisper Large.
      </p>

      <form onSubmit={add} className="flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Program name, e.g. discord.exe"
          className="flex-1 h-9 px-3 rounded-lg bg-canvas border border-line font-mono-code text-[12px] focus:outline-none focus:border-ink"
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          className="h-9 px-3 rounded-lg bg-ink text-on-ink text-[12.5px] font-medium flex items-center gap-1.5 disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" /> Add rule
        </button>
      </form>
    </section>
  );
}

// ------------------------------------------------------------------ Overlay placement

export function OverlayPlacement({ settings, save }: { settings: AppSettings; save: Save }) {
  const notch = settings.overlayStyle === "notch";
  return (
    <div className="border-t border-line pt-4 space-y-4">
      <Row title="Show on" desc="Which screen the overlay appears on when you have more than one.">
        <div className="w-[260px]">
          <Segmented
            value={settings.overlayMonitor}
            options={[
              { id: "cursor", label: "Screen with mouse" },
              { id: "primary", label: "Main screen" },
            ]}
            onChange={(overlayMonitor) => save({ overlayMonitor })}
          />
        </div>
      </Row>
      <Row
        title={notch ? "Distance from top" : "Distance from taskbar"}
        desc="Nudge the overlay further into the screen."
      >
        <Slider
          label="Overlay offset"
          value={settings.overlayOffset}
          min={-40}
          max={400}
          step={4}
          format={(v) => `${v}px`}
          onChange={(overlayOffset) => save({ overlayOffset })}
        />
      </Row>
      <Row title="Opacity">
        <Slider
          label="Overlay opacity"
          value={settings.overlayOpacity}
          min={30}
          max={100}
          step={5}
          format={(v) => `${v}%`}
          onChange={(overlayOpacity) => save({ overlayOpacity })}
        />
      </Row>
      <Row title="Keep 'Pasted' visible for" desc="How long the confirmation stays before the overlay hides.">
        <select
          value={settings.overlayHoldMs}
          onChange={(e) => save({ overlayHoldMs: Number(e.target.value) })}
          className={`${select} w-[150px]`}
          aria-label="Confirmation hold time"
        >
          <option value={500}>0.5 s</option>
          <option value={900}>0.9 s</option>
          <option value={1500}>1.5 s</option>
          <option value={3000}>3 s</option>
          <option value={5000}>5 s</option>
        </select>
      </Row>
    </div>
  );
}

// ------------------------------------------------------------------ Privacy & backup

export function PrivacySection({
  settings,
  save,
  onImported,
}: {
  settings: AppSettings;
  save: Save;
  /** Called after a backup's vocabulary/styles are merged, so the dashboard can refresh. */
  onImported: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  const doExport = async () => {
    try {
      const path = await api.exportBackup();
      setNote({ ok: true, text: `Backup saved to ${path}. Your API key is never included.` });
    } catch (err) {
      setNote({ ok: false, text: String(err) });
    }
  };

  const doImport = async (file: File) => {
    try {
      const json = await file.text();
      const merged = await api.importBackup(json);
      // Keep this machine's API key and device unless the backup's are meaningful here.
      await save({ ...merged, byok: { ...merged.byok, apiKey: settings.byok.apiKey }, onboardingCompleted: true });
      onImported();
      setNote({ ok: true, text: "Backup restored: settings, vocabulary and app styles." });
    } catch (err) {
      setNote({ ok: false, text: err instanceof Error ? err.message : String(err) });
    }
  };

  return (
    <section className={card}>
      <h2 className="text-[14px] font-semibold">Privacy &amp; Backup</h2>
      <Row title="Save dictation history" desc="Turn off to keep nothing on disk after a dictation is pasted.">
        <Toggle checked={settings.saveHistory} onChange={(v) => save({ saveHistory: v })} label="Save history" />
      </Row>
      {settings.saveHistory && (
        <Row title="Delete history older than" desc="Old entries are cleaned up automatically.">
          <select
            value={settings.historyRetentionDays}
            onChange={(e) => save({ historyRetentionDays: Number(e.target.value) })}
            className={`${select} w-[150px]`}
            aria-label="History retention"
          >
            <option value={0}>Keep forever</option>
            <option value={1}>1 day</option>
            <option value={7}>7 days</option>
            <option value={30}>30 days</option>
            <option value={90}>90 days</option>
            <option value={365}>1 year</option>
          </select>
        </Row>
      )}
      <Row title="Check for updates" desc="Asks GitHub once per launch whether a newer version exists. Nothing about you is sent.">
        <Toggle checked={settings.checkForUpdates} onChange={(v) => save({ checkForUpdates: v })} label="Check for updates" />
      </Row>
      <div className="border-t border-line pt-4">
        <Row title="Backup" desc="Settings, vocabulary and app styles in one file, for a new PC or a fresh install.">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={doExport}
              className="h-9 px-3 rounded-lg border border-line text-[12.5px] font-medium flex items-center gap-1.5 hover:border-ink"
            >
              <Download className="h-3.5 w-3.5" /> Export
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="h-9 px-3 rounded-lg border border-line text-[12.5px] font-medium flex items-center gap-1.5 hover:border-ink"
            >
              <Upload className="h-3.5 w-3.5" /> Import
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) doImport(f);
              }}
            />
          </div>
        </Row>
        {note && <p className={`mt-2 text-[12px] ${note.ok ? "text-success" : "text-danger"}`}>{note.text}</p>}
      </div>
      <div className="border-t border-line pt-4">
        <Row
          title="Something not working?"
          desc="Copies app version, models, recent errors and settings (no API key, no dictations) to paste into a GitHub issue."
        >
          <div className="flex gap-2">
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(await api.diagnosticsReport());
                  setNote({ ok: true, text: "Diagnostics copied. Paste them into a new GitHub issue." });
                } catch (err) {
                  setNote({ ok: false, text: String(err) });
                }
              }}
              className="h-9 px-3 rounded-lg border border-line text-[12.5px] font-medium hover:border-ink"
            >
              Copy diagnostics
            </button>
            <button
              type="button"
              onClick={() => api.openProjectUrl("https://github.com/sumitttt4/betterwispr-win/issues/new?template=bug_report.yml")}
              className="h-9 px-3 rounded-lg border border-line text-[12.5px] font-medium hover:border-ink"
            >
              Report an issue
            </button>
          </div>
        </Row>
      </div>
    </section>
  );
}
