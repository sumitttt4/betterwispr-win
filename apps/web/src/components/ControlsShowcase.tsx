"use client";

import { useState } from "react";
import {
  Bell,
  CornerDownLeft,
  DatabaseBackup,
  Hourglass,
  Image as ImageIcon,
  MonitorSmartphone,
  Repeat2,
  ShieldOff,
  Trash2,
  X,
} from "lucide-react";

function Switch({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className={`relative h-5 w-9 rounded-full transition-all shrink-0 ${
        on ? "bg-gradient-to-r from-emerald-400 to-teal-500 shadow-[0_0_14px_-2px_rgba(16,185,129,0.65)]" : "bg-fg/15"
      }`}
    >
      <span
        className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${on ? "left-[18px]" : "left-0.5"}`}
      />
    </button>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="font-mono-code text-[11px] px-1.5 py-0.5 rounded-md border border-fg/[0.12] bg-canvas text-fg">
      {children}
    </kbd>
  );
}

// ------------------------------------------------------------------ output playground

const SPOKEN_EN = "we hit twenty five percent more sign ups this week heart emoji";
const SPOKEN_ES = "subimos un veinticinco por ciento más de registros esta semana emoji de corazón";

function renderOutput(o: { digits: boolean; emoji: boolean }) {
  const amount = o.digits ? "25%" : "twenty-five percent";
  return `We hit ${amount} more sign-ups this week${o.emoji ? " ❤️" : ", heart emoji."}`;
}

function OutputPlayground() {
  const [digits, setDigits] = useState(true);
  const [emoji, setEmoji] = useState(true);
  const [space, setSpace] = useState(false);
  const [translate, setTranslate] = useState(false);

  const out = renderOutput({ digits, emoji });

  const rows: { label: string; hint: string; on: boolean; set: () => void }[] = [
    { label: "Numbers as digits", hint: '"twenty five percent" → 25%', on: digits, set: () => setDigits((v) => !v) },
    { label: "Spoken emoji", hint: '"heart emoji" → ❤️', on: emoji, set: () => setEmoji((v) => !v) },
    { label: "Space after each dictation", hint: "Sentences never run together", on: space, set: () => setSpace((v) => !v) },
    { label: "Translate to English", hint: "Speak any language (Whisper Large)", on: translate, set: () => setTranslate((v) => !v) },
  ];

  return (
    <div className="relative overflow-hidden lg:col-span-7 bg-surface/80 backdrop-blur-xl border border-fg/[0.08] rounded-2xl p-6 flex flex-col gap-5 shadow-[0_30px_80px_-40px_rgba(16,185,129,0.45)]">
      <span aria-hidden className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/80 to-transparent" />
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[18px] font-semibold text-fg">Output, your way</h3>
        <span className="font-mono-code text-[11px] text-muted">Try the switches</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-4 rounded-xl bg-canvas border border-fg/[0.08]">
          <div className="font-mono-code text-[10.5px] uppercase tracking-wider text-faint mb-2">
            You say {translate && <span className="text-live normal-case tracking-normal">· Spanish</span>}
          </div>
          <p className="text-[14px] leading-relaxed text-muted italic">“{translate ? SPOKEN_ES : SPOKEN_EN}”</p>
        </div>
        <div className="p-4 rounded-xl bg-canvas border border-emerald-400/30 shadow-[0_0_0_4px_rgba(16,185,129,0.06),0_10px_30px_-12px_rgba(16,185,129,0.45)]">
          <div className="font-mono-code text-[10.5px] uppercase tracking-wider text-emerald-500 mb-2">Pasted</div>
          <p className="text-[14px] leading-relaxed text-fg">
            {out}
            {space && <span className="text-live font-mono-code" title="trailing space">␣</span>}
            <span className="inline-block w-[2px] h-[1.05em] align-[-2px] bg-fg ml-[1px] animate-pulse" />
          </p>
        </div>
      </div>

      <div className="divide-y divide-fg/[0.06] border border-fg/[0.08] rounded-xl">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-4 px-4 py-3">
            <div>
              <div className="text-[13.5px] font-medium text-fg">{r.label}</div>
              <div className="text-[12px] text-muted">{r.hint}</div>
            </div>
            <Switch on={r.on} onClick={r.set} label={r.label} />
          </div>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ per-app rules

type Rule = { app: string; off: boolean; enter: boolean; type: boolean; noHistory: boolean };

const INITIAL_RULES: Rule[] = [
  { app: "slack.exe", off: false, enter: true, type: false, noHistory: false },
  { app: "windowsterminal.exe", off: false, enter: false, type: true, noHistory: false },
  { app: "keepass.exe", off: true, enter: false, type: false, noHistory: true },
];

const RULE_COLS: { key: keyof Omit<Rule, "app">; label: string }[] = [
  { key: "off", label: "Off" },
  { key: "enter", label: "Enter" },
  { key: "type", label: "Type" },
  { key: "noHistory", label: "No log" },
];

function AppRules() {
  const [rules, setRules] = useState(INITIAL_RULES);
  const [draft, setDraft] = useState("");
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    let app = draft.trim().toLowerCase();
    if (!app) return;
    if (!app.endsWith(".exe")) app += ".exe";
    if (!rules.some((r) => r.app === app))
      setRules((rs) => [...rs, { app, off: false, enter: true, type: false, noHistory: false }]);
    setDraft("");
  };
  return (
    <div className="relative overflow-hidden lg:col-span-5 bg-surface/80 backdrop-blur-xl border border-fg/[0.08] rounded-2xl p-6 flex flex-col shadow-[0_30px_80px_-40px_rgba(139,92,246,0.5)]">
      <span aria-hidden className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-violet-400/80 to-transparent" />
      <h3 className="text-[18px] font-semibold text-fg">Per-app rules</h3>
      <p className="text-[13.5px] text-muted mt-1 mb-5 leading-relaxed">
        Press Enter after pasting in chat apps, type instead of paste in terminals, or switch dictation off where
        it doesn&apos;t belong.
      </p>
      <div className="border border-fg/[0.08] rounded-xl overflow-hidden text-[12px]">
        <div className="grid grid-cols-[1fr_repeat(4,40px)_24px] sm:grid-cols-[1fr_repeat(4,48px)_28px] items-center bg-canvas px-3 h-8 text-[10.5px] font-medium text-muted">
          <span>App</span>
          {RULE_COLS.map((c) => (
            <span key={c.key} className="text-center">
              {c.label}
            </span>
          ))}
          <span />
        </div>
        {rules.map((r, i) => (
          <div key={r.app} className="grid grid-cols-[1fr_repeat(4,40px)_24px] sm:grid-cols-[1fr_repeat(4,48px)_28px] items-center px-3 h-11 border-t border-fg/[0.06]">
            <span className="font-mono-code text-[11.5px] text-fg truncate pr-2">{r.app}</span>
            {RULE_COLS.map((c) => (
              <span key={c.key} className="flex justify-center">
                <Switch
                  on={r[c.key]}
                  label={`${c.label} for ${r.app}`}
                  onClick={() => setRules((rs) => rs.map((x, j) => (j === i ? { ...x, [c.key]: !x[c.key] } : x)))}
                />
              </span>
            ))}
            <button
              type="button"
              aria-label={`Remove ${r.app}`}
              onClick={() => setRules((rs) => rs.filter((_, j) => j !== i))}
              className="h-6 w-6 rounded-md flex items-center justify-center text-faint hover:text-fg"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        {rules.length === 0 && (
          <button
            type="button"
            onClick={() => setRules(INITIAL_RULES)}
            className="w-full h-11 border-t border-fg/[0.06] text-muted hover:text-fg"
          >
            Restore examples
          </button>
        )}
      </div>
      <form onSubmit={add} className="mt-3 flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="discord.exe"
          aria-label="Add an app"
          className="flex-1 min-w-0 h-9 px-3 rounded-lg bg-canvas border border-fg/[0.08] font-mono-code text-[12px] text-fg placeholder:text-faint focus:outline-none focus:border-fg/40"
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          className="h-9 px-3 rounded-lg bg-fg text-canvas text-[12.5px] font-medium disabled:opacity-40"
        >
          Add rule
        </button>
      </form>
      <div className="mt-auto pt-5 flex items-center gap-2 text-[12px] text-muted">
        <CornerDownLeft className="h-3.5 w-3.5" />
        Dictate in Slack, and it sends itself.
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ small cards

type Hue = [string, string];
const SMALL: { icon: React.ComponentType<{ className?: string }>; title: string; body: React.ReactNode; hue: Hue }[] = [
  {
    icon: X,
    title: "Esc to cancel",
    hue: ["#FB7185", "#E11D48"],
    body: (
      <>
        Changed your mind mid-sentence? <Kbd>Esc</Kbd> throws the recording away, nothing gets pasted.
      </>
    ),
  },
  {
    icon: Repeat2,
    title: "Paste it again",
    hue: ["#A78BFA", "#7C3AED"],
    body: (
      <>
        Landed in the wrong window? A second shortcut like <Kbd>Alt</Kbd> <Kbd>Shift</Kbd> <Kbd>V</Kbd> re-pastes
        your last dictation.
      </>
    ),
  },
  {
    icon: Hourglass,
    title: "Stops when you do",
    hue: ["#FBBF24", "#F97316"],
    body: "Auto-stop after 1–5 seconds of silence, plus a max length so a stuck key can't record forever.",
  },
  {
    icon: Bell,
    title: "Soft chimes",
    hue: ["#34D399", "#0D9488"],
    body: "Gentle start, stop and cancel sounds with their own volume, for when you're not looking at the screen.",
  },
  {
    icon: MonitorSmartphone,
    title: "Overlay placement",
    hue: ["#38BDF8", "#6366F1"],
    body: "Pick the screen with your mouse or your main one, nudge it from the edge, and set its opacity.",
  },
  {
    icon: ImageIcon,
    title: "Your pet, literally",
    hue: ["#F472B6", "#C026D3"],
    body: "Upload a photo of your own cat or dog and it rides along in the overlay, reacting while you talk.",
  },
  {
    icon: ShieldOff,
    title: "History on your terms",
    hue: ["#94A3B8", "#475569"],
    body: "Keep everything, auto-delete after 1 day to a year, or save nothing at all.",
  },
  {
    icon: DatabaseBackup,
    title: "One-file backup",
    hue: ["#2DD4BF", "#10B981"],
    body: "Export settings, vocabulary and app styles to move to a new PC. Your API key is never included.",
  },
];

export function ControlsShowcase() {
  return (
    <section id="controls" className="relative py-20 border-t border-fg/[0.08] overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute left-[8%] top-[18%] h-[420px] w-[520px] rounded-full bg-emerald-500/[0.13] blur-[120px]" />
        <div className="absolute right-[4%] top-[8%] h-[380px] w-[460px] rounded-full bg-violet-500/[0.13] blur-[120px]" />
        <div className="absolute left-[38%] bottom-[2%] h-[360px] w-[560px] rounded-full bg-amber-400/[0.10] blur-[130px]" />
      </div>
      <div className="relative max-w-[1040px] mx-auto px-6">
        <div className="max-w-[640px] mb-12">
          <p className="inline-flex items-center gap-2 font-mono-code text-[11.5px] uppercase tracking-wider text-muted mb-3 px-2.5 py-1 rounded-full border border-fg/[0.1] bg-surface/60 backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-emerald-400 to-violet-400" />
            Controls
          </p>
          <h2 className="font-display text-[40px] md:text-[50px] leading-[1.06] text-fg">
            Tuned to how you work. <span className="bg-gradient-to-r from-emerald-500 via-teal-400 to-violet-500 bg-clip-text text-transparent">
              Every app, every habit.
            </span>
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <OutputPlayground />
          <AppRules />
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {SMALL.map(({ icon: Icon, title, body, hue }) => (
            <div
              key={title}
              className="group relative overflow-hidden bg-surface border border-fg/[0.08] rounded-2xl p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-fg/[0.16]"
            >
              {/* soft colored glow in the corner, brighter on hover */}
              <span
                aria-hidden
                className="pointer-events-none absolute -top-16 -left-16 h-44 w-44 rounded-full blur-3xl opacity-[0.18] group-hover:opacity-35 transition-opacity duration-500"
                style={{ background: hue[0] }}
              />
              <span
                aria-hidden
                className="pointer-events-none absolute inset-x-6 top-0 h-px opacity-70"
                style={{ background: `linear-gradient(90deg, transparent, ${hue[0]}, transparent)` }}
              />
              <span
                className="relative h-9 w-9 rounded-xl flex items-center justify-center mb-4 ring-1 ring-white/20"
                style={{
                  background: `linear-gradient(135deg, ${hue[0]}, ${hue[1]})`,
                  boxShadow: `0 8px 20px -6px ${hue[1]}AA, inset 0 1px 0 rgba(255,255,255,0.35)`,
                }}
              >
                <Icon className="h-4 w-4 text-white drop-shadow-sm" />
              </span>
              <h3 className="relative text-[15px] font-semibold text-fg">{title}</h3>
              <p className="relative text-[13px] text-muted mt-1.5 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
