"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ShieldCheck,
  Cpu,
  ArrowRight,
  Command,
  BookOpen,
  Users,
  CheckSquare,
  Square,
} from "lucide-react";

type StyleTab = "personal" | "work" | "email";

const STYLE_SAMPLES: Record<
  StyleTab,
  { label: string; apps: string; output: string }
> = {
  personal: {
    label: "Personal",
    apps: "whatsapp.exe · discord.exe",
    output: "running 10 mins late, start the call without me and I'll jump right in",
  },
  work: {
    label: "Work",
    apps: "slack.exe · code.exe · notion.exe",
    output:
      "Running 10 minutes late. Please start the call without me and I will join shortly.",
  },
  email: {
    label: "Email",
    apps: "outlook.exe · thunderbird.exe",
    output:
      "Hi everyone,\n\nI am running about 10 minutes late. Please go ahead and start the call without me, and I will join as soon as I am back at my desk.",
  },
};

const MODELS = [
  {
    id: "parakeet",
    name: "Parakeet TDT v3",
    engine: "sherpa-onnx",
    disk: "640 MB",
    ram: "850 MB RAM",
    meta: "25 languages · Live partials",
    note: "Runs well below real-time latency on Windows CPUs with live streaming captions.",
  },
  {
    id: "whisper",
    name: "Whisper Large v3 Turbo",
    engine: "whisper-rs",
    disk: "574 MB",
    ram: "1.1 GB VRAM",
    meta: "99 languages · CUDA / DirectML",
    note: "Multilingual powerhouse with hardware GPU acceleration on Windows.",
  },
  {
    id: "byok",
    name: "Sarvam AI / OpenAI BYOK",
    engine: "optional API",
    disk: "0 MB",
    ram: "Cloud opt-in",
    meta: "Your own API key",
    note: "Off by default. Bring your own endpoint key only if you explicitly enable it.",
  },
];

const VOICE_COMMANDS = [
  { spoken: '"comma"', result: "," },
  { spoken: '"period"', result: "." },
  { spoken: '"question mark"', result: "?" },
  { spoken: '"new paragraph"', result: "Paragraph break" },
  { spoken: '"scratch that"', result: "Undo clause" },
];

const VOCAB_RULES = [
  { spoken: "better whisper", target: "BetterWispr", learned: false },
  { spoken: "parakeet tdt", target: "Parakeet TDT v3", learned: false },
  { spoken: "wasapi", target: "WASAPI", learned: true },
  { spoken: "sherpa onyx", target: "sherpa-onnx", learned: true },
];

const MEETING_LINES = [
  { speaker: "Me", text: "Can we ship the Windows installer on Friday?" },
  { speaker: "Them", text: "Friday works once CI signs off on the MSI bundle." },
  { speaker: "Me", text: "Great, I will publish the release notes today." },
];

const MEETING_ACTIONS = [
  { label: "Verify Windows MSI & NSIS bundle", done: true },
  { label: "Tag v0.1.0 release on GitHub", done: true },
  { label: "Share launch notes with team", done: false },
];

export function BentoFeatures() {
  const [styleTab, setStyleTab] = useState<StyleTab>("work");
  const [selectedModel, setSelectedModel] = useState("parakeet");

  return (
    <section id="features" className="py-20 border-t border-fg/[0.08]">
      <div className="max-w-[1040px] mx-auto px-6">
        <div className="max-w-[640px] mb-12">
          <p className="font-mono-code text-[11.5px] uppercase tracking-wider text-muted mb-2">
            Built for Windows
          </p>
          <h2 className="font-display text-[40px] md:text-[50px] leading-[1.06] text-fg">
            Speak in any app. <span className="text-muted">BetterWispr handles the rest.</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Card 1: Local-Only Architecture Flow (col-span-8) */}
          <div className="md:col-span-8 bg-surface border border-fg/[0.08] rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-fg">
                  <ShieldCheck className="h-4 w-4 text-live" />
                  Local-Only Pipeline
                </span>
                <span className="font-mono-code text-[11px] px-2 py-0.5 rounded bg-live/10 border border-live/25 text-live">
                  0 bytes uploaded
                </span>
              </div>
              <h3 className="text-[19px] font-semibold text-fg">
                Audio never leaves your machine
              </h3>
              <p className="text-[13.5px] text-muted mt-1 max-w-[540px]">
                Native Rust capture via Windows WASAPI, resampled in memory to 16kHz PCM, transcribed on-device, and pasted straight into your cursor with automatic clipboard restore.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-2.5 items-stretch">
              {[
                { step: "01", title: "WASAPI Mic", sub: "cpal capture" },
                { step: "02", title: "16kHz PCM", sub: "rubato DSP" },
                { step: "03", title: "Local Model", sub: "ONNX / Whisper" },
                { step: "04", title: "Auto-Paste", sub: "Ctrl + V restore" },
              ].map((node, idx) => (
                <div
                  key={node.step}
                  className="h-full p-3.5 rounded-xl bg-canvas border border-fg/[0.08] relative flex flex-col justify-between"
                >
                  <div className="font-mono-code text-[10px] text-faint">{node.step}</div>
                  <div className="text-[13px] font-medium text-fg mt-0.5">{node.title}</div>
                  <div className="font-mono-code text-[10.5px] text-muted mt-0.5">
                    {node.sub}
                  </div>
                  {idx < 3 && (
                    <ArrowRight className="hidden sm:block h-3.5 w-3.5 text-faint absolute -right-3 top-1/2 -translate-y-1/2 z-10 bg-surface rounded-full" />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Card 2: Animated Hold-to-Talk Keycap Tile (col-span-4) */}
          <div className="md:col-span-4 bg-surface border border-fg/[0.08] rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <h3 className="text-[18px] font-semibold text-fg">Hold to talk</h3>
              <p className="text-[13px] text-muted mt-1">
                Hold Alt + Space while you speak and release to paste, or switch to Press-to-Toggle.
              </p>
            </div>

            <div className="my-6 flex flex-col items-center gap-4">
              <div className="flex items-center gap-2 font-mono-code text-[13px] text-fg">
                <kbd className="animate-keypress rounded-lg border border-fg/15 bg-surface-2 px-3.5 py-2">
                  Alt
                </kbd>
                <span className="text-faint">+</span>
                <kbd className="animate-keypress w-24 rounded-lg border border-fg/15 bg-surface-2 px-3.5 py-2 text-center">
                  Space
                </kbd>
              </div>
              <div className="inline-flex p-1 rounded-lg bg-canvas border border-fg/[0.08] text-[11.5px]">
                <span className="rounded-md bg-fg px-2.5 py-1 text-canvas font-medium">
                  Hold to talk
                </span>
                <span className="px-2.5 py-1 text-muted">Press to toggle</span>
              </div>
            </div>

            <div className="font-mono-code text-[11px] text-faint">
              Works with Ctrl, Alt, Win, or F-keys
            </div>
          </div>

          {/* Card 3: One-Click Local Models (col-span-5) */}
          <div className="md:col-span-5 bg-surface border border-fg/[0.08] rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-fg mb-2">
                <Cpu className="h-4 w-4 text-[#4F7CFF]" />
                Pick Your Engine
              </div>
              <h3 className="text-[18px] font-semibold text-fg">
                Fast CPU or 99-language GPU
              </h3>
            </div>

            <div className="mt-4 space-y-2">
              {MODELS.map((m) => {
                const active = selectedModel === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedModel(m.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? "border-fg/30 bg-surface-2"
                        : "border-fg/[0.07] bg-canvas/60 hover:border-fg/15"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13.5px] font-semibold text-fg">{m.name}</span>
                      <span className="font-mono-code text-[11px] text-muted">{m.disk}</span>
                    </div>
                    <div className="font-mono-code text-[11px] text-muted mt-1">
                      {m.ram} · {m.meta}
                    </div>
                    {active && (
                      <p className="text-[12px] text-muted mt-1.5 leading-snug">{m.note}</p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Card 4: Live App-Aware Style Switcher (col-span-7) */}
          <div className="md:col-span-7 bg-surface border border-fg/[0.08] rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
                <h3 className="text-[18px] font-semibold text-fg">
                  App-Aware Tone Styles
                </h3>
                <div className="inline-flex p-0.5 rounded-lg bg-canvas border border-fg/[0.08]">
                  {(["personal", "work", "email"] as StyleTab[]).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setStyleTab(tab)}
                      className={`px-3 py-1 rounded-md text-[12px] font-medium transition-colors cursor-pointer ${
                        styleTab === tab
                          ? "bg-fg text-canvas"
                          : "text-muted hover:text-fg"
                      }`}
                    >
                      {STYLE_SAMPLES[tab].label}
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-[13px] text-muted">
                Spoken:{" "}
                <span className="italic text-faint">
                  &ldquo;um running ten mins late start the call without me and i will jump right in&rdquo;
                </span>
              </p>
            </div>

            <div className="mt-4 p-4 rounded-xl bg-canvas border border-fg/[0.08] flex-1 min-h-[168px] flex flex-col justify-between gap-4">
              <div>
                <div className="font-mono-code text-[11px] text-[#4F7CFF] mb-2.5">
                  Win32 foreground: {STYLE_SAMPLES[styleTab].apps}
                </div>
                <AnimatePresence mode="wait">
                  <motion.p
                    key={styleTab}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16 }}
                    className="text-[14.5px] leading-relaxed text-fg whitespace-pre-wrap"
                  >
                    {STYLE_SAMPLES[styleTab].output}
                  </motion.p>
                </AnimatePresence>
              </div>
              <div className="pt-3 border-t border-fg/[0.06] font-mono-code text-[10.5px] text-faint">
                Detected automatically via GetForegroundWindow() + QueryFullProcessImageNameW
              </div>
            </div>
          </div>

          {/* Card 5: Meeting Notes Dual-Stream WASAPI Loopback (col-span-12) */}
          <div className="md:col-span-12 bg-surface border border-fg/[0.08] rounded-2xl p-6 flex flex-col justify-between">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-fg">
                  <Users className="h-4 w-4 text-live" />
                  Meeting Notes Built In
                </span>
                <p className="text-[13px] text-muted mt-1">
                  Records your mic as Me and Zoom, Meet, or Teams system audio as Them without virtual audio cables, then summarizes locally via Ollama.
                </p>
              </div>
              <span className="font-mono-code text-[10.5px] px-2.5 py-1 rounded bg-canvas border border-fg/[0.08] text-muted w-fit shrink-0">
                WASAPI Loopback
              </span>
            </div>

            <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-4 rounded-xl bg-canvas border border-fg/[0.08] space-y-2.5">
                {MEETING_LINES.map((item, i) => (
                  <div key={i} className="text-[12.5px] leading-snug">
                    <span
                      className={`font-mono-code text-[11px] mr-2 ${
                        item.speaker === "Me" ? "text-live" : "text-[#4F7CFF]"
                      }`}
                    >
                      {item.speaker}:
                    </span>
                    <span className="text-fg-soft">{item.text}</span>
                  </div>
                ))}
              </div>
              <div className="p-4 rounded-xl bg-canvas border border-fg/[0.08] space-y-2.5">
                <div className="font-mono-code text-[10.5px] uppercase tracking-wider text-faint">
                  Local Action Items
                </div>
                {MEETING_ACTIONS.map((a) => (
                  <div key={a.label} className="flex items-start gap-2 text-[12.5px] text-fg-soft">
                    {a.done ? (
                      <CheckSquare className="h-3.5 w-3.5 text-live shrink-0 mt-0.5" />
                    ) : (
                      <Square className="h-3.5 w-3.5 text-faint shrink-0 mt-0.5" />
                    )}
                    <span>{a.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Card 6: Voice Commands (col-span-6) */}
          <div className="md:col-span-6 bg-surface border border-fg/[0.08] rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-fg mb-2">
                <Command className="h-4 w-4 text-muted" />
                Voice Commands
              </div>
              <p className="text-[13px] text-muted">
                Instant Rust regex handles punctuation and rollbacks cleanly without waiting on an LLM.
              </p>
            </div>

            <div className="mt-4 space-y-1.5">
              {VOICE_COMMANDS.map((cmd) => (
                <div
                  key={cmd.spoken}
                  className="flex items-center justify-between gap-3 text-[13px] py-2 border-b border-fg/[0.06] last:border-b-0"
                >
                  <span className="text-muted whitespace-nowrap">{cmd.spoken}</span>
                  <span className="font-mono-code text-[11.5px] px-2 py-0.5 rounded bg-canvas border border-fg/[0.08] text-fg whitespace-nowrap">
                    {cmd.result}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Card 7: Custom Vocabulary (col-span-6) */}
          <div className="md:col-span-6 bg-surface border border-fg/[0.08] rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-fg mb-2">
                <BookOpen className="h-4 w-4 text-muted" />
                Custom Vocabulary
              </div>
              <p className="text-[13px] text-muted">
                Spell acronyms, repos, and product names your way every single time.
              </p>
            </div>

            <div className="mt-4 space-y-2">
              {VOCAB_RULES.map((rule) => (
                <div
                  key={rule.spoken}
                  className="px-3 py-2 rounded-lg bg-canvas border border-fg/[0.08] flex items-center justify-between gap-3 text-[12.5px]"
                >
                  <span className="text-muted whitespace-nowrap">&ldquo;{rule.spoken}&rdquo;</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-faint">&rarr;</span>
                    <span className="font-mono-code text-fg whitespace-nowrap">
                      {rule.target}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
