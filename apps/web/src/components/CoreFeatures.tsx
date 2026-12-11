import { Cpu, Command, Layers, Lock, SlidersHorizontal, Sparkles } from "lucide-react";

const FEATURES = [
  {
    icon: Cpu,
    title: "100% local speech engines",
    body: "Runs Parakeet TDT v3 (sherpa-onnx) or Whisper Large v3 Turbo right on your CPU or GPU. Zero audio leaves your PC.",
  },
  {
    icon: Layers,
    title: "Notch or floating capsule",
    body: "Pick a top-edge notch or a compact pill above the taskbar. Follows your active monitor and never steals focus.",
  },
  {
    icon: Sparkles,
    title: "Instant Rust cleanup",
    body: "Strips filler words and false starts, formats numbers and punctuation, and supports 'scratch that' voice undo.",
  },
  {
    icon: SlidersHorizontal,
    title: "Per-app tone and rules",
    body: "Detects the active .exe to match casual or email tone, press Enter in Slack, type in terminals, or pause in sensitive apps.",
  },
  {
    icon: Command,
    title: "Shortcuts tuned to you",
    body: "Hold-to-talk or toggle, Esc to cancel, silence auto-stop, and a quick hotkey to re-paste your last dictation.",
  },
  {
    icon: Lock,
    title: "Private history and backup",
    body: "Local SQLite history with custom vocabulary, configurable retention, and one-file backup with API keys excluded.",
  },
];

const STEPS = [
  {
    num: "01",
    title: "Install once",
    body: "Run the Windows installer and download Parakeet TDT v3 in one click. No account or login.",
  },
  {
    num: "02",
    title: "Hold Alt + Space",
    body: "Speak naturally in Slack, Outlook, VS Code, or any text box while the indicator listens locally.",
  },
  {
    num: "03",
    title: "Release to paste",
    body: "Text is cleaned, styled for the active app, pasted into your cursor, and your clipboard is restored.",
  },
];

export function CoreFeatures() {
  return (
    <section id="features" className="py-16 sm:py-20 border-t border-fg/[0.08]">
      <div className="max-w-[1040px] mx-auto px-6">
        <div className="max-w-[560px] mb-10">
          <p className="font-mono-code text-[11px] uppercase tracking-wider text-muted mb-2">
            Built for Windows
          </p>
          <h2 className="font-display text-[34px] sm:text-[42px] leading-[1.08] text-fg">
            Everything you need. <span className="text-muted">Nothing in the cloud.</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-fg/[0.08] border border-fg/[0.08] rounded-2xl overflow-hidden">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="bg-surface p-6 flex flex-col gap-3">
              <div className="h-8 w-8 rounded-lg bg-canvas border border-fg/[0.08] flex items-center justify-center text-fg">
                <Icon className="h-4 w-4" />
              </div>
              <h3 className="text-[15.5px] font-semibold text-fg">{title}</h3>
              <p className="text-[13.5px] leading-relaxed text-muted">{body}</p>
            </div>
          ))}
        </div>

        <ol className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          {STEPS.map((step) => (
            <li
              key={step.num}
              className="rounded-xl bg-surface/60 border border-fg/[0.08] px-5 py-4 flex items-start gap-3.5"
            >
              <span className="font-mono-code text-[11px] px-2 py-0.5 rounded bg-canvas border border-fg/[0.08] text-muted shrink-0 mt-0.5">
                {step.num}
              </span>
              <div>
                <h3 className="text-[14.5px] font-semibold text-fg">{step.title}</h3>
                <p className="text-[13px] leading-relaxed text-muted mt-1">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
