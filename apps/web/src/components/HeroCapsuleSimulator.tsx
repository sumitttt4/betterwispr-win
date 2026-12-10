"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Mic } from "lucide-react";

interface DemoScenario {
  id: string;
  appName: string;
  appExe: string;
  style: string;
  spokenChunks: string[];
  cleaned: string;
  removedFillers: number;
  wpm: number;
}

const SCENARIOS: DemoScenario[] = [
  {
    id: "slack",
    appName: "Slack",
    appExe: "slack.exe",
    style: "Casual",
    spokenChunks: [
      "um hey team",
      "i i just pushed",
      "the windows build comma",
      "uh can you check the installer",
      "before we tag v0.1 question mark",
    ],
    cleaned:
      "Hey team, I just pushed the Windows build. Can you check the installer before we tag v0.1?",
    removedFillers: 4,
    wpm: 152,
  },
  {
    id: "outlook",
    appName: "Outlook",
    appExe: "outlook.exe",
    style: "Email",
    spokenChunks: [
      "uh hi maya comma",
      "thanks for sending the benchmark",
      "period new paragraph",
      "let us review the latency numbers",
      "at two pm scratch that at three pm",
    ],
    cleaned:
      "Hi Maya, thanks for sending the benchmark.\n\nLet us review the latency numbers at 3 PM.",
    removedFillers: 5,
    wpm: 148,
  },
  {
    id: "whatsapp",
    appName: "WhatsApp",
    appExe: "whatsapp.exe",
    style: "Very Casual",
    spokenChunks: [
      "um grabbing coffee",
      "in five minutes",
      "uh want anything",
      "question mark",
    ],
    cleaned: "grabbing coffee in five minutes, want anything?",
    removedFillers: 2,
    wpm: 156,
  },
];

type SimPhase = "idle" | "listening" | "transcribing" | "pasted";

export function HeroCapsuleSimulator() {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [phase, setPhase] = useState<SimPhase>("idle");
  const [chunkIndex, setChunkIndex] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [bars, setBars] = useState<number[]>(Array(12).fill(0.18));

  const phaseRef = useRef<SimPhase>("idle");
  const holdActiveRef = useRef(false);
  const scenario = SCENARIOS[scenarioIdx];

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const startHolding = useCallback(() => {
    if (holdActiveRef.current || phaseRef.current === "transcribing") return;
    holdActiveRef.current = true;
    setPhase("listening");
    setChunkIndex(1);
    setElapsedSec(0);
  }, []);

  const stopHolding = useCallback(() => {
    if (!holdActiveRef.current) return;
    holdActiveRef.current = false;
    setPhase("transcribing");
    window.setTimeout(() => {
      setPhase("pasted");
    }, 520);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) {
          startHolding();
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.key === "Alt") {
        if (holdActiveRef.current) {
          e.preventDefault();
          stopHolding();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [startHolding, stopHolding]);

  useEffect(() => {
    if (phase !== "listening") {
      setBars(Array(12).fill(0.16));
      return;
    }

    const waveTimer = window.setInterval(() => {
      setBars((prev) =>
        prev.map((_, i) => {
          const centerBias = 1 - (Math.abs(i - 5.5) / 7.5) * 0.3;
          const level = (0.2 + Math.random() * 0.8) * centerBias;
          return Math.max(0.14, Math.min(1, level));
        }),
      );
      setElapsedSec((s) => Number((s + 0.1).toFixed(1)));
    }, 100);

    const chunkTimer = window.setInterval(() => {
      setChunkIndex((idx) => Math.min(scenario.spokenChunks.length, idx + 1));
    }, 520);

    return () => {
      window.clearInterval(waveTimer);
      window.clearInterval(chunkTimer);
    };
  }, [phase, scenario.spokenChunks.length]);

  const partialTranscript = scenario.spokenChunks.slice(0, chunkIndex).join(" ");

  return (
    <section id="demo" className="py-16 md:py-24">
      <div className="max-w-[1040px] mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="font-mono-code text-[11.5px] uppercase tracking-wider text-[#969BB0] mb-2">
              Live Interactive Simulator
            </p>
            <h2 className="font-display text-[36px] md:text-[46px] leading-[1.06] text-[#F5F6FA]">
              Try the capsule right in your browser.
            </h2>
          </div>
          <p className="text-[13.5px] text-[#969BB0] max-w-[360px]">
            Hold{" "}
            <kbd className="font-mono-code text-[12px] px-1.5 py-0.5 rounded bg-[#171923] border border-white/10 text-[#F5F6FA]">
              Alt + Space
            </kbd>{" "}
            on your keyboard or press and hold the floating pill below.
          </p>
        </div>

        {/* Dotted Greek-key halftone artwork framing the live Windows desktop simulator */}
        <div className="relative rounded-3xl overflow-hidden bg-[#0D0E14] border border-white/[0.08] p-6 sm:p-10 md:p-14">
          <img
            src="/assets/halftone-frame.jpg"
            alt=""
            aria-hidden="true"
            className="halftone-dark pointer-events-none select-none absolute inset-0 h-full w-full object-fill opacity-55"
          />

          <div className="relative z-10 max-w-[760px] mx-auto bg-[#111218]/95 backdrop-blur-md border border-white/[0.1] rounded-2xl overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.65)]">
            {/* Simulated Windows App Title Bar */}
            <div className="px-5 py-3 bg-[#161822] border-b border-white/[0.08] flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-1.5">
                {SCENARIOS.map((sc, idx) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => {
                      setScenarioIdx(idx);
                      setPhase("idle");
                      setChunkIndex(0);
                      setElapsedSec(0);
                    }}
                    className={`px-3 py-1 rounded-md text-[12px] font-medium border transition-colors cursor-pointer ${
                      idx === scenarioIdx
                        ? "bg-[#F5F6FA] border-[#F5F6FA] text-[#09090B]"
                        : "bg-transparent border-transparent text-[#969BB0] hover:text-[#F5F6FA]"
                    }`}
                  >
                    {sc.appName}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 font-mono-code text-[11px] text-[#969BB0]">
                <span>{scenario.appExe}</span>
                <span className="text-white/20">/</span>
                <span className="text-[#F5F6FA]">{scenario.style}</span>
              </div>
            </div>

            {/* Simulated Target Editor Canvas */}
            <div className="p-6 md:p-8 min-h-[224px] flex flex-col justify-between bg-[#111218]">
              <div className="space-y-3 text-left">
                <div className="flex items-center justify-between text-[12px] text-[#969BB0]">
                  <span>
                    {phase === "listening"
                      ? "Capturing via WASAPI (16kHz mono PCM)..."
                      : phase === "transcribing"
                        ? "Running Light cleanup + Win32 style rules..."
                        : phase === "pasted"
                          ? `Pasted via Ctrl + V (${scenario.wpm} wpm, ${scenario.removedFillers} fillers removed)`
                          : "Raw speech preview. Hold Alt + Space or press the capsule to dictate."}
                  </span>
                  {phase === "pasted" && (
                    <span className="inline-flex items-center gap-1 font-mono-code text-[11px] text-[#10B981]">
                      <Check className="h-3 w-3" />
                      Clean
                    </span>
                  )}
                </div>

                <div className="min-h-[88px] p-4 rounded-xl bg-[#09090B] border border-white/[0.08] text-[15px] leading-relaxed text-[#F5F6FA]">
                  <AnimatePresence mode="wait">
                    {phase === "idle" && (
                      <motion.span
                        key="idle"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="text-[#6E738A]"
                      >
                        &ldquo;{scenario.spokenChunks.join(" ")}&rdquo;
                      </motion.span>
                    )}

                    {phase === "listening" && (
                      <motion.span
                        key="listening"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="text-[#969BB0]"
                      >
                        {partialTranscript}
                        <span className="inline-block w-1.5 h-4 bg-[#10B981] ml-1 align-middle animate-pulse" />
                      </motion.span>
                    )}

                    {phase === "transcribing" && (
                      <motion.span
                        key="transcribing"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 0.6 }}
                        exit={{ opacity: 0 }}
                        className="text-[#969BB0]"
                      >
                        {scenario.spokenChunks.join(" ")}
                      </motion.span>
                    )}

                    {phase === "pasted" && (
                      <motion.span
                        key="pasted"
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="text-[#F5F6FA] whitespace-pre-wrap font-medium"
                      >
                        {scenario.cleaned}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Interactive 260x56 Floating Capsule */}
              <div className="mt-7 flex flex-col items-center gap-2.5">
                <button
                  type="button"
                  onMouseDown={startHolding}
                  onMouseUp={stopHolding}
                  onMouseLeave={() => {
                    if (holdActiveRef.current) stopHolding();
                  }}
                  onTouchStart={(e) => {
                    e.preventDefault();
                    startHolding();
                  }}
                  onTouchEnd={(e) => {
                    e.preventDefault();
                    stopHolding();
                  }}
                  className={`w-[260px] h-[56px] rounded-full bg-[#161822] border transition-all select-none px-4 flex items-center justify-between gap-3 cursor-pointer ${
                    phase === "listening"
                      ? "border-[#10B981] shadow-[0_0_28px_rgba(16,185,129,0.22)] scale-[1.02]"
                      : "border-white/[0.14] shadow-[0_10px_28px_rgba(0,0,0,0.45)] hover:border-white/30"
                  }`}
                  aria-label="Hold to simulate BetterWispr voice dictation"
                >
                  {phase === "listening" ? (
                    <>
                      <span className="relative flex h-2.5 w-2.5 shrink-0">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-60" />
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#10B981]" />
                      </span>
                      <div className="flex items-center justify-center gap-[3px] h-6 flex-1">
                        {bars.map((level, idx) => (
                          <span
                            key={idx}
                            className="w-[3px] rounded-full bg-[#F5F6FA] transition-[height] duration-75"
                            style={{
                              height: `${Math.max(4, Math.round(level * 22))}px`,
                              opacity: 0.35 + level * 0.65,
                            }}
                          />
                        ))}
                      </div>
                      <span className="font-mono-code text-[11px] text-[#969BB0] tabular-nums">
                        {elapsedSec.toFixed(1)}s
                      </span>
                    </>
                  ) : phase === "transcribing" ? (
                    <div className="flex items-center justify-center gap-2.5 w-full">
                      <span className="h-3.5 w-3.5 rounded-full border-[1.75px] border-white/15 border-t-[#F5F6FA] animate-spin" />
                      <span className="text-[12.5px] font-medium text-[#F5F6FA]">Cleaning...</span>
                    </div>
                  ) : phase === "pasted" ? (
                    <div className="flex items-center justify-between w-full">
                      <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#10B981]">
                        <Check className="h-3.5 w-3.5" />
                        Pasted
                      </span>
                      <span className="font-mono-code text-[11px] text-[#969BB0]">Hold again</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between w-full">
                      <span className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[#F5F6FA]">
                        <Mic className="h-3.5 w-3.5 text-[#10B981]" />
                        Hold to dictate
                      </span>
                      <span className="font-mono-code text-[11px] px-2 py-0.5 rounded bg-[#09090B] border border-white/10 text-[#F5F6FA]">
                        Alt + Space
                      </span>
                    </div>
                  )}
                </button>

                <span className="font-mono-code text-[11px] text-[#969BB0]">
                  260 x 56px frameless pill · never steals focus from active window
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
