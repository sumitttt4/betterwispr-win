"use client";

import { useState } from "react";
import { ChevronDown, Trash2, Volume2 } from "lucide-react";

function Switch({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className={`relative h-[18px] w-8 rounded-full transition-colors shrink-0 ${on ? "bg-live" : "bg-fg/15"}`}
    >
      <span
        className={`absolute top-[2px] h-[14px] w-[14px] rounded-full bg-white shadow-sm transition-all ${
          on ? "left-[16px]" : "left-[2px]"
        }`}
      />
    </button>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex min-w-[26px] h-[26px] items-center justify-center px-1.5 font-mono-code text-[11px] rounded-md border border-fg/[0.12] border-b-[2px] bg-surface text-fg">
      {children}
    </kbd>
  );
}

/** One grid cell: pastel stage with a product mock, then a numbered title + copy. */
function Cell({
  n,
  stage,
  title,
  body,
  children,
}: {
  n: number;
  stage: "peach" | "mint" | "sky" | "lilac";
  title: string;
  body: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-canvas p-4 sm:p-6 flex flex-col">
      <div className={`stage stage-${stage} rounded-2xl p-5 sm:p-7 h-[300px] sm:h-[330px] flex items-center justify-center`}>
        {children}
      </div>
      <div className="px-1 pt-6 pb-2">
        <h3 className="text-[17px] font-medium text-fg">
          <span className="text-faint mr-2.5 tabular-nums">{n}</span>
          {title}
        </h3>
        <p className="text-[14.5px] text-muted mt-2 leading-relaxed max-w-[440px]">{body}</p>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ 1. output

function OutputMock() {
  const [digits, setDigits] = useState(true);
  const [emoji, setEmoji] = useState(true);
  const out = `We hit ${digits ? "25%" : "twenty-five percent"} more sign-ups this week${emoji ? " ❤️" : ", heart emoji."}`;
  return (
    <div className="mock w-full max-w-[380px] rounded-2xl p-4 border border-fg/[0.06]">
      <div className="flex justify-end">
        <p className="max-w-[85%] rounded-2xl rounded-br-md bg-fg/[0.06] px-3.5 py-2 text-[13px] text-muted italic">
          “we hit twenty five percent more sign ups this week heart emoji”
        </p>
      </div>
      <div className="mt-3 rounded-xl border border-fg/[0.1] px-3.5 py-3">
        <div className="font-mono-code text-[10px] uppercase tracking-wider text-faint mb-1">Pasted</div>
        <p className="text-[14px] text-fg leading-snug">
          {out}
          <span className="inline-block w-[2px] h-[1em] align-[-2px] bg-fg ml-[1px] animate-pulse" />
        </p>
      </div>
      <div className="mt-3 flex flex-col gap-2.5 px-1">
        <div className="flex items-center justify-between text-[12.5px] text-fg">
          Numbers as digits <Switch on={digits} onClick={() => setDigits((v) => !v)} label="Numbers as digits" />
        </div>
        <div className="flex items-center justify-between text-[12.5px] text-fg">
          Spoken emoji <Switch on={emoji} onClick={() => setEmoji((v) => !v)} label="Spoken emoji" />
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ 2. per-app rules

type Rule = { app: string; name: string; enter: boolean; type: boolean; off: boolean };
const RULES: Rule[] = [
  { app: "slack.exe", name: "Slack", enter: true, type: false, off: false },
  { app: "windowsterminal.exe", name: "Terminal", enter: false, type: true, off: false },
  { app: "keepass.exe", name: "KeePass", enter: false, type: false, off: true },
];
const RULE_GRID = "grid grid-cols-[1fr_46px_46px_46px_22px] sm:grid-cols-[1fr_50px_50px_50px_24px] items-center px-4";

function RulesMock() {
  const [rules, setRules] = useState(RULES);
  const flip = (i: number, k: "enter" | "type" | "off") =>
    setRules((rs) => rs.map((r, j) => (j === i ? { ...r, [k]: !r[k] } : r)));
  return (
    <div className="mock w-full max-w-[380px] rounded-2xl border border-fg/[0.06] overflow-hidden">
      <div className={`${RULE_GRID} h-9 text-[10.5px] text-faint border-b border-fg/[0.06]`}>
        <span>App</span>
        <span className="text-center">Enter</span>
        <span className="text-center">Type</span>
        <span className="text-center">Off</span>
        <span />
      </div>
      {rules.map((r, i) => (
        <div key={r.app} className={`${RULE_GRID} h-[52px] border-b border-fg/[0.06] last:border-0`}>
          <span className="min-w-0">
            <span className="block text-[13px] text-fg">{r.name}</span>
            <span className="block font-mono-code text-[10.5px] text-faint truncate">{r.app}</span>
          </span>
          {(["enter", "type", "off"] as const).map((k) => (
            <span key={k} className="flex justify-center">
              <Switch on={r[k]} onClick={() => flip(i, k)} label={`${k} for ${r.name}`} />
            </span>
          ))}
          <button
            type="button"
            aria-label={`Remove ${r.name}`}
            onClick={() => setRules((rs) => rs.filter((_, j) => j !== i))}
            className="text-faint hover:text-fg flex justify-end"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
      {rules.length === 0 && (
        <button type="button" onClick={() => setRules(RULES)} className="w-full h-[52px] text-[12.5px] text-muted hover:text-fg">
          Restore examples
        </button>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ 3. esc / paste again

function KeysMock() {
  const [cancelled, setCancelled] = useState(false);
  return (
    <div className="w-full max-w-[380px] flex flex-col items-center gap-5">
      <div className="h-11 px-4 rounded-full bg-[#111111] text-white flex items-center justify-between gap-3 min-w-[240px] shadow-[0_16px_32px_-12px_rgba(0,0,0,0.5)]">
        {cancelled ? (
          <span className="mx-auto text-[12.5px] text-white/70">Cancelled, nothing pasted</span>
        ) : (
          <>
            <span className="h-2 w-2 rounded-full bg-live" />
            <span className="flex items-center gap-[3px] h-4">
              {[5, 10, 14, 8, 12, 6, 13, 9, 4, 11].map((h, i) => (
                <span key={i} className="w-[3px] rounded-full bg-white/80" style={{ height: h }} />
              ))}
            </span>
            <span className="font-mono-code text-[11px] text-white/60">0:04</span>
          </>
        )}
      </div>
      <div className="mock rounded-2xl border border-fg/[0.06] w-full p-4 space-y-3">
        <button
          type="button"
          onClick={() => setCancelled((c) => !c)}
          className="w-full flex items-center justify-between text-[12.5px] text-fg"
        >
          <span>Cancel a dictation</span>
          <Kbd>Esc</Kbd>
        </button>
        <div className="h-px bg-fg/[0.06]" />
        <div className="flex items-center justify-between text-[12.5px] text-fg">
          <span>Paste last again</span>
          <span className="flex gap-1">
            <Kbd>Alt</Kbd>
            <Kbd>Shift</Kbd>
            <Kbd>V</Kbd>
          </span>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ 4. recording & sounds

function RecordingMock() {
  const [vol, setVol] = useState(40);
  return (
    <div className="mock w-full max-w-[380px] rounded-2xl border border-fg/[0.06] p-4 space-y-3.5">
      {[
        ["Stop when I go quiet", "After 1.5 s"],
        ["Longest recording", "5 minutes"],
      ].map(([label, value]) => (
        <div key={label} className="flex items-center justify-between text-[12.5px] text-fg">
          <span>{label}</span>
          <span className="h-8 pl-3 pr-2 rounded-lg border border-fg/[0.1] flex items-center gap-1.5 text-[12px] text-fg-soft">
            {value} <ChevronDown className="h-3.5 w-3.5 text-faint" />
          </span>
        </div>
      ))}
      <div className="h-px bg-fg/[0.06]" />
      <div className="flex items-center justify-between gap-4 text-[12.5px] text-fg">
        <span className="flex items-center gap-1.5">
          <Volume2 className="h-3.5 w-3.5 text-muted" /> Chime volume
        </span>
        <span className="flex items-center gap-2.5">
          <input
            type="range"
            min={5}
            max={100}
            step={5}
            value={vol}
            aria-label="Chime volume"
            onChange={(e) => setVol(Number(e.target.value))}
            className="w-24 sm:w-28 accent-[var(--site-live)]"
          />
          <span className="w-8 text-right font-mono-code text-[11px] text-muted tabular-nums">{vol}%</span>
        </span>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ section

const MORE: [string, string][] = [
  ["Overlay placement", "Screen with your mouse or your main one, distance from the edge, opacity."],
  ["Your own pet", "Upload a photo of your cat or dog and it rides along in the overlay."],
  ["History on your terms", "Keep everything, auto-delete after a day to a year, or save nothing."],
  ["One-file backup", "Move settings, vocabulary and styles to a new PC. API keys never included."],
];

export function ControlsShowcase() {
  return (
    <section id="controls" className="py-20 border-t border-fg/[0.08]">
      <div className="max-w-[1040px] mx-auto px-6">
        <div className="max-w-[640px] mb-12">
          <p className="font-mono-code text-[11.5px] uppercase tracking-wider text-muted mb-2">Controls</p>
          <h2 className="font-display text-[40px] md:text-[50px] leading-[1.06] text-fg">
            Tuned to how you work. <span className="text-muted">Every app, every habit.</span>
          </h2>
        </div>

        {/* gap-px over a tinted background draws the hairline grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-px bg-fg/[0.08] border border-fg/[0.08]">
          <Cell
            n={1}
            stage="peach"
            title="Output, your way"
            body="Numbers as digits, spoken emoji, a space after each dictation, or speak any language and get English."
          >
            <OutputMock />
          </Cell>
          <Cell
            n={2}
            stage="mint"
            title="Rules for every app"
            body="Press Enter after pasting in Slack, type instead of paste in terminals, switch off in your password manager."
          >
            <RulesMock />
          </Cell>
          <Cell
            n={3}
            stage="sky"
            title="Change your mind"
            body="Esc throws a recording away. A second shortcut re-pastes your last dictation when it lands in the wrong window."
          >
            <KeysMock />
          </Cell>
          <Cell
            n={4}
            stage="lilac"
            title="Stops when you do"
            body="Auto-stop after a pause, a hard limit so a stuck key can't record forever, and soft chimes you can actually hear."
          >
            <RecordingMock />
          </Cell>
        </div>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-6">
          {MORE.map(([t, b]) => (
            <div key={t} className="border-t border-fg/[0.1] pt-4">
              <h4 className="text-[14px] font-medium text-fg">{t}</h4>
              <p className="text-[13px] text-muted mt-1 leading-relaxed">{b}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
