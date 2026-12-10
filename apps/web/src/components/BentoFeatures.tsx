"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ShieldCheck, Cpu, ArrowRight, Command, BookOpen } from "lucide-react";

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
    output: "Running 10 minutes late. Please start the call without me and I will join shortly.",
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
    note: "Runs blazing fast on Windows CPUs with instant streaming captions.",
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
];

const VOICE_COMMANDS = [
  { spoken: '"comma"', result: "," },
  { spoken: '"period"', result: "." },
  { spoken: '"question mark"', result: "?" },
  { spoken: '"new paragraph"', result: "Paragraph break" },
  { spoken: '"scratch that"', result: "Deletes previous clause" },
];

const VOCAB_RULES = [
  { spoken: "better whisper", target: "BetterWispr" },
  { spoken: "parakeet tdt", target: "Parakeet TDT v3" },
  { spoken: "wasapi", target: "WASAPI" },
  { spoken: "sherpa onyx", target: "sherpa-onnx" },
];

export function BentoFeatures() {
  const [styleTab, setStyleTab] = useState<StyleTab>("work");
  const [selectedModel, setSelectedModel] = useState("parakeet");

  return (
    <section id="features" className="py-20 border-t border-[#E5E7EB]">
      <div className="max-w-[1040px] mx-auto px-6">
        <div className="max-w-[600px] mb-12">
          <p className="font-mono-code text-[11.5px] uppercase tracking-wider text-[#6B7280] mb-2">
            Built for Windows
          </p>
          <h2 className="font-display text-[40px] md:text-[48px] leading-[1.06] text-[#111111]">
            Local-first engineering. Zero cloud compromises.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Card 1: Local-Only Architecture Flow (col-span-7) */}
          <div className="md:col-span-7 bg-white border border-[#E5E7EB] rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#111111]">
                  <ShieldCheck className="h-4 w-4 text-[#10B981]" />
                  Local-Only Pipeline
                </span>
                <span className="font-mono-code text-[11px] px-2 py-0.5 rounded bg-[#10B981]/10 text-[#10B981]">
                  0 bytes uploaded
                </span>
              </div>
              <h3 className="text-[18px] font-semibold text-[#111111]">
                Audio never leaves your machine
              </h3>
              <p className="text-[13.5px] text-[#6B7280] mt-1">
                Native Rust capture via Windows WASAPI, resampled in memory to 16kHz PCM, transcribed on-device, and pasted directly into your active cursor.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-2 items-center">
              {[
                { step: "01", title: "WASAPI Mic", sub: "cpal capture" },
                { step: "02", title: "16kHz PCM", sub: "rubato DSP" },
                { step: "03", title: "Local Model", sub: "ONNX / Whisper" },
                { step: "04", title: "Auto-Paste", sub: "Ctrl + V restore" },
              ].map((node, idx) => (
                <div
                  key={node.step}
                  className="p-3 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] relative"
                >
                  <div className="font-mono-code text-[10px] text-[#6B7280]">{node.step}</div>
                  <div className="text-[13px] font-medium text-[#111111] mt-0.5">{node.title}</div>
                  <div className="font-mono-code text-[10.5px] text-[#6B7280] mt-0.5">
                    {node.sub}
                  </div>
                  {idx < 3 && (
                    <ArrowRight className="hidden sm:block h-3.5 w-3.5 text-[#9CA3AF] absolute -right-2.5 top-1/2 -translate-y-1/2 z-10 bg-white rounded-full" />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Card 2: Model Selector (col-span-5) */}
          <div className="md:col-span-5 bg-white border border-[#E5E7EB] rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-[#111111] mb-3">
                <Cpu className="h-4 w-4" />
                One-Click Local Models
              </div>
              <h3 className="text-[18px] font-semibold text-[#111111]">
                Pick speed or 99 languages
              </h3>
            </div>

            <div className="mt-4 space-y-2.5">
              {MODELS.map((m) => {
                const active = selectedModel === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedModel(m.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? "border-[#111111] bg-[#FAFAFA]"
                        : "border-[#E5E7EB] bg-white hover:border-[#D1D5DB]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13.5px] font-semibold text-[#111111]">{m.name}</span>
                      <span className="font-mono-code text-[11px] text-[#6B7280]">{m.disk}</span>
                    </div>
                    <div className="font-mono-code text-[11px] text-[#6B7280] mt-1">
                      {m.ram} · {m.meta}
                    </div>
                    {active && (
                      <p className="text-[12px] text-[#6B7280] mt-1.5 leading-snug">{m.note}</p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Card 3: Live App-Aware Style Switcher (col-span-6) */}
          <div className="md:col-span-6 bg-white border border-[#E5E7EB] rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
                <h3 className="text-[18px] font-semibold text-[#111111]">
                  App-Aware Tone Styles
                </h3>
                <div className="inline-flex p-0.5 rounded-lg bg-[#FAFAFA] border border-[#E5E7EB]">
                  {(["personal", "work", "email"] as StyleTab[]).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setStyleTab(tab)}
                      className={`px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors cursor-pointer ${
                        styleTab === tab
                          ? "bg-[#111111] text-white"
                          : "text-[#6B7280] hover:text-[#111111]"
                      }`}
                    >
                      {STYLE_SAMPLES[tab].label}
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-[13px] text-[#6B7280]">
                Spoken: <span className="italic">&ldquo;um running ten mins late start the call without me and i will jump right in&rdquo;</span>
              </p>
            </div>

            <div className="mt-4 p-4 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] min-h-[124px] flex flex-col justify-between">
              <div className="font-mono-code text-[11px] text-[#6B7280] mb-2">
                {STYLE_SAMPLES[styleTab].apps}
              </div>
              <AnimatePresence mode="wait">
                <motion.p
                  key={styleTab}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                  className="text-[14px] leading-relaxed text-[#111111] whitespace-pre-wrap"
                >
                  {STYLE_SAMPLES[styleTab].output}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>

          {/* Card 4: Voice Commands (col-span-3) */}
          <div className="md:col-span-3 bg-white border border-[#E5E7EB] rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-[#111111] mb-3">
                <Command className="h-4 w-4" />
                Voice Commands
              </div>
              <p className="text-[12.5px] text-[#6B7280]">
                Instant Rust regex handles punctuation and rollbacks.
              </p>
            </div>

            <div className="mt-4 space-y-2">
              {VOICE_COMMANDS.map((cmd) => (
                <div
                  key={cmd.spoken}
                  className="flex items-center justify-between gap-2 text-[12px] py-1.5 border-b border-[#F3F4F6] last:border-b-0"
                >
                  <span className="text-[#6B7280]">{cmd.spoken}</span>
                  <span className="font-mono-code text-[11px] px-1.5 py-0.5 rounded bg-[#FAFAFA] border border-[#E5E7EB] text-[#111111]">
                    {cmd.result}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Card 5: Learned Vocabulary (col-span-3) */}
          <div className="md:col-span-3 bg-white border border-[#E5E7EB] rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-[#111111] mb-3">
                <BookOpen className="h-4 w-4" />
                Custom Vocabulary
              </div>
              <p className="text-[12.5px] text-[#6B7280]">
                Nail acronyms, repos, and product names every time.
              </p>
            </div>

            <div className="mt-4 space-y-2">
              {VOCAB_RULES.map((rule) => (
                <div
                  key={rule.spoken}
                  className="p-2 rounded-lg bg-[#FAFAFA] border border-[#E5E7EB] flex items-center justify-between gap-2 text-[11.5px]"
                >
                  <span className="text-[#6B7280] truncate">{rule.spoken}</span>
                  <span className="font-mono-code text-[#111111] shrink-0">{rule.target}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
