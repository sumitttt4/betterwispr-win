"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";

const FAQS = [
  {
    q: "Does BetterWispr really work 100% offline?",
    a: "Yes. Microphone capture uses Windows WASAPI, speech recognition runs locally via sherpa-onnx (Parakeet TDT v3) or whisper.cpp (Whisper Large v3 Turbo), cleanup runs natively in Rust, and history stays in a local SQLite database. Zero audio leaves your PC unless you opt in to a BYOK API endpoint.",
  },
  {
    q: "Do I need a dedicated GPU?",
    a: "No. Everything runs on your CPU. Parakeet TDT v3 (INT8) transcribes faster than real time on a typical Windows laptop with under 1 GB of RAM. Whisper Large v3 Turbo is heavier: it adds 99-language support and translation, but is slower on older machines.",
  },
  {
    q: "What happens if I dictate into an Administrator window?",
    a: "Windows UIPI blocks simulated keystrokes into elevated admin windows. BetterWispr detects that automatically, keeps the cleaned transcript on your clipboard, and shows a 'Copied' status so you never lose what you said.",
  },
  {
    q: "Windows says “Windows protected your PC”. Is it safe?",
    a: "That screen appears for any installer that isn't code-signed yet, which costs money for a free project. Click More info, then Run anyway. The installer is built in public by GitHub Actions from the source in this repository, so you can check exactly what it contains.",
  },
  {
    q: "Is BetterWispr for Windows open source?",
    a: "Yes. It is licensed under Apache License 2.0. You can inspect every line of the Rust audio engine, Win32 foreground detection, and Tauri v2 desktop app on GitHub.",
  },
];

export function SetupAndFaq() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id="faq" className="py-16 sm:py-20 border-t border-fg/[0.08]">
      <div className="max-w-[1040px] mx-auto px-6">
        <div className="grid gap-8 md:grid-cols-[1fr_2fr]">
          <div>
            <p className="font-mono-code text-[11px] uppercase tracking-wider text-muted">
              FAQ
            </p>
            <h2 className="font-display text-[34px] sm:text-[42px] leading-[1.08] text-fg mt-2">
              Common <span className="text-muted">questions.</span>
            </h2>
          </div>

          <div className="border-t border-fg/[0.08] divide-y divide-fg/[0.08]">
            {FAQS.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="w-full py-4 text-left flex items-center justify-between gap-4 cursor-pointer group"
                    aria-expanded={isOpen}
                  >
                    <span className="text-[15px] font-medium text-fg">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-muted shrink-0 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-fg" : ""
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
                        <p className="pb-4 text-[13.5px] leading-relaxed text-muted">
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
  );
}
