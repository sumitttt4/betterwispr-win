"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";

const STEPS = [
  {
    num: "01",
    title: "Set up once",
    body: "Run the Windows installer, then download Parakeet TDT v3 (about 640 MB) in one click. No account, no login, no API key.",
  },
  {
    num: "02",
    title: "Hold and speak",
    body: "Hold Alt + Space in Slack, Outlook, VS Code, or any text field. The notch (or capsule) appears without stealing focus.",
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
    a: "Windows UIPI blocks simulated keystrokes into elevated admin windows unless BetterWispr is also elevated. When auto-paste is blocked, BetterWispr keeps the cleaned transcript on your clipboard and shows a subtle 'Copied' badge in the notch or capsule so you never lose a word.",
  },
  {
    q: "How does Medium cleanup with Ollama work?",
    a: "Light cleanup is instant and deterministic using Rust regex rules. If you want deeper phrasing polish or structured email rewrites, switch to Medium mode in Settings and point BetterWispr to your local Ollama instance at http://localhost:11434.",
  },
  {
    q: "What is notch mode?",
    a: "Notch mode shows the listening indicator as a black pill hanging from the top edge of your screen, similar to a phone's dynamic island. It expands while you talk and tucks away once your text is pasted. Prefer something lower? Switch to the floating capsule in Settings → Dictation Overlay.",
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
      {/* 3-Step Guide (Editorial 1fr / 2fr split inspired by betterwispr.com) */}
      <section id="how-it-works" className="py-20 border-t border-white/[0.08]">
        <div className="max-w-[1040px] mx-auto px-6">
          <div className="grid gap-10 md:grid-cols-[1fr_2fr]">
            <div>
              <p className="font-mono-code text-[11.5px] uppercase tracking-wider text-[#969BB0]">
                From thought to text
              </p>
              <h2 className="font-display text-[38px] md:text-[46px] leading-[1.06] text-[#F5F6FA] mt-3">
                One shortcut.
                <br />
                Your everyday apps.
              </h2>
            </div>

            <ol className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {STEPS.map((step) => (
                <li
                  key={step.num}
                  className="bg-[#111218] border border-white/[0.08] rounded-2xl p-5 flex flex-col justify-between"
                >
                  <span className="font-mono-code text-[11.5px] px-2 py-0.5 rounded bg-[#09090B] border border-white/[0.08] text-[#F5F6FA] w-fit">
                    {step.num}
                  </span>
                  <div className="mt-6">
                    <h3 className="text-[16px] font-semibold text-[#F5F6FA] whitespace-nowrap mb-2">
                      {step.title}
                    </h3>
                    <p className="text-[13px] leading-relaxed text-[#969BB0]">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* FAQ Accordion (Editorial 1fr / 2fr split) */}
      <section id="faq" className="py-20 border-t border-white/[0.08]">
        <div className="max-w-[1040px] mx-auto px-6">
          <div className="grid gap-10 md:grid-cols-[1fr_2fr]">
            <div>
              <p className="font-mono-code text-[11.5px] uppercase tracking-wider text-[#969BB0]">
                Before you download
              </p>
              <h2 className="font-display text-[38px] md:text-[46px] leading-[1.06] text-[#F5F6FA] mt-3">
                A few good questions.
              </h2>
            </div>

            <div className="border-t border-white/[0.08] divide-y divide-white/[0.08]">
              {FAQS.map((item, idx) => {
                const isOpen = openIdx === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenIdx(isOpen ? null : idx)}
                      className="w-full py-5 text-left flex items-center justify-between gap-4 cursor-pointer group"
                      aria-expanded={isOpen}
                    >
                      <span className="text-[15.5px] font-medium text-[#F5F6FA] group-hover:text-white transition-colors">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-[#969BB0] shrink-0 transition-transform duration-200 ${
                          isOpen ? "rotate-180 text-[#F5F6FA]" : ""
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
                          <p className="pb-5 text-[14px] leading-relaxed text-[#969BB0]">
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
        </div>
      </section>
    </>
  );
}
