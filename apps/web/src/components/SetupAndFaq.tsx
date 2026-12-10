"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";

const STEPS = [
  {
    num: "01",
    title: "Set up once",
    body: "Install the Windows .exe or run winget. Download Parakeet TDT v3 (640 MB) in one click. No account, no login, no API key required.",
  },
  {
    num: "02",
    title: "Hold and speak",
    body: "Hold Alt + Space in Slack, Outlook, VS Code, or any Windows text field. The frameless capsule appears bottom-center without stealing focus.",
  },
  {
    num: "03",
    title: "Release to type",
    body: "Let go to run instant Rust filler cleanup, apply your app-specific tone, paste cleanly via Ctrl + V, and restore your previous clipboard.",
  },
];

const FAQS = [
  {
    q: "Does BetterWispr really work 100% offline?",
    a: "Yes. Microphone capture uses Windows WASAPI, speech recognition runs locally via sherpa-onnx (Parakeet TDT v3) or whisper-rs (Whisper Large v3 Turbo), Light cleanup runs natively in Rust, and your transcript history is stored in a local SQLite database. Zero audio or text ever leaves your machine unless you explicitly opt in to a BYOK API endpoint.",
  },
  {
    q: "Do I need an NVIDIA GPU to run it?",
    a: "No. Parakeet TDT v3 (INT8) runs well below real-time latency on standard Windows laptop CPUs with under 1 GB RAM. If you have a discrete GPU, Whisper Large v3 Turbo supports CUDA, Vulkan, and DirectML hardware acceleration.",
  },
  {
    q: "What happens if I dictate into an elevated Administrator window?",
    a: "Windows UIPI blocks simulated keystrokes into elevated admin windows unless BetterWispr is also elevated. When auto-paste is blocked, BetterWispr keeps the cleaned transcript on your clipboard and shows a subtle 'Copied to clipboard' badge in the capsule so you never lose a word.",
  },
  {
    q: "How does Medium cleanup with Ollama work?",
    a: "Light cleanup is instant and deterministic using Rust regex rules. If you want deeper phrasing polish or structured email rewrites, switch to Medium mode in Settings and point BetterWispr to your local Ollama instance at http://localhost:11434.",
  },
  {
    q: "Is BetterWispr for Windows open source?",
    a: "Yes. BetterWispr for Windows is licensed under the permissive Apache License 2.0. You can inspect every line of the Rust audio engine, Win32 foreground detection, and React UI on GitHub.",
  },
];

export function SetupAndFaq() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <>
      {/* 3-Step Guide */}
      <section className="py-20 border-t border-[#E5E7EB]">
        <div className="max-w-[1040px] mx-auto px-6">
          <p className="font-mono-code text-[11.5px] uppercase tracking-wider text-[#6B7280] mb-2">
            How It Works
          </p>
          <h2 className="font-display text-[40px] md:text-[48px] leading-[1.06] text-[#111111] mb-12">
            Ready in sixty seconds.
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {STEPS.map((step) => (
              <div
                key={step.num}
                className="bg-white border border-[#E5E7EB] rounded-2xl p-6 flex flex-col justify-between"
              >
                <span className="font-mono-code text-[12px] px-2 py-0.5 rounded bg-[#FAFAFA] border border-[#E5E7EB] text-[#111111] w-fit">
                  {step.num}
                </span>
                <div className="mt-6">
                  <h3 className="text-[18px] font-semibold text-[#111111] mb-2">{step.title}</h3>
                  <p className="text-[13.5px] leading-relaxed text-[#6B7280]">{step.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section id="faq" className="py-20 border-t border-[#E5E7EB]">
        <div className="max-w-[780px] mx-auto px-6">
          <div className="mb-10">
            <p className="font-mono-code text-[11.5px] uppercase tracking-wider text-[#6B7280] mb-2">
              Questions
            </p>
            <h2 className="font-display text-[40px] md:text-[48px] leading-[1.06] text-[#111111]">
              Frequently asked.
            </h2>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-2xl divide-y divide-[#E5E7EB]">
            {FAQS.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="w-full px-6 py-4.5 text-left flex items-center justify-between gap-4 cursor-pointer"
                    aria-expanded={isOpen}
                  >
                    <span className="text-[15px] font-medium text-[#111111]">{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-[#6B7280] shrink-0 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-[#111111]" : ""
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className="overflow-hidden"
                      >
                        <p className="px-6 pb-5 text-[14px] leading-relaxed text-[#6B7280]">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
