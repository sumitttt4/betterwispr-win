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

  // Support holding Alt + Space directly on the landing page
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

  // Animate waveform & partial caption chunks while listening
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
    <div className="w-full max-w-[780px] mx-auto mt-12">
      <div className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden shadow-[0_12px_36px_rgba(17,17,17,0.05)]">
        {/* Simulated Windows App Bar */}
        <div className="px-5 py-3 bg-[#FAFAFA] border-b border-[#E5E7EB] flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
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
                className={`px-2.5 py-1 rounded-md text-[12px] font-medium border transition-colors ${
                  idx === scenarioIdx
                    ? "bg-white border-[#111111] text-[#111111]"
                    : "bg-transparent border-transparent text-[#6B7280] hover:text-[#111111]"
                }`}
              >
                {sc.appName}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 font-mono-code text-[11px] text-[#6B7280]">
            <span>{scenario.appExe}</span>
            <span className="text-[#D1D5DB]">/</span>
            <span className="text-[#111111]">{scenario.style}</span>
          </div>
        </div>

        {/* Simulated Target Editor Canvas */}
        <div className="p-6 md:p-8 min-h-[210px] flex flex-col justify-between relative bg-white">
          <div className="space-y-3 text-left">
            <div className="flex items-center justify-between text-[12px] text-[#6B7280]">
              <span>
                {phase === "listening"
                  ? "Capturing via WASAPI (16kHz mono PCM)..."
                  : phase === "transcribing"
                    ? "Running Light cleanup + Win32 style rules..."
                    : phase === "pasted"
                      ? `Pasted via Ctrl + V (${scenario.wpm} wpm, ${scenario.removedFillers} fillers removed)`
                      : "Try it right here: hold Alt + Space on your keyboard, or press and hold the capsule below."}
              </span>
              {phase === "pasted" && (
                <span className="inline-flex items-center gap-1 font-mono-code text-[11px] text-[#10B981]">
                  <Check className="h-3 w-3" />
                  Clean
                </span>
              )}
            </div>

            <div className="min-h-[84px] p-4 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] text-[15px] leading-relaxed text-[#111111]">
              <AnimatePresence mode="wait">
                {phase === "idle" && (
                  <motion.span
                    key="idle"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="text-[#9CA3AF]"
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
                    className="text-[#6B7280]"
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
                    className="text-[#6B7280]"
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
                    className="text-[#111111] whitespace-pre-wrap font-medium"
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
              className={`w-[260px] h-[56px] rounded-full bg-white border transition-all select-none px-4 flex items-center justify-between gap-3 cursor-pointer ${
                phase === "listening"
                  ? "border-[#111111] shadow-[0_8px_28px_rgba(17,17,17,0.14)] scale-[1.02]"
                  : "border-[#E5E7EB] shadow-[0_6px_22px_rgba(17,17,17,0.08)] hover:border-[#111111]"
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
                        className="w-[3px] rounded-full bg-[#111111] transition-[height] duration-75"
                        style={{
                          height: `${Math.max(4, Math.round(level * 22))}px`,
                          opacity: 0.35 + level * 0.65,
                        }}
                      />
                    ))}
                  </div>
                  <span className="font-mono-code text-[11px] text-[#6B7280] tabular-nums">
                    {elapsedSec.toFixed(1)}s
                  </span>
                </>
              ) : phase === "transcribing" ? (
                <div className="flex items-center justify-center gap-2.5 w-full">
                  <span className="h-3.5 w-3.5 rounded-full border-[1.75px] border-[#E5E7EB] border-t-[#111111] animate-spin" />
                  <span className="text-[12.5px] font-medium text-[#111111]">Cleaning...</span>
                </div>
              ) : phase === "pasted" ? (
                <div className="flex items-center justify-between w-full">
                  <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#10B981]">
                    <Check className="h-3.5 w-3.5" />
                    Pasted
                  </span>
                  <span className="font-mono-code text-[11px] text-[#6B7280]">Hold again</span>
                </div>
              ) : (
                <div className="flex items-center justify-between w-full">
                  <span className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[#111111]">
                    <Mic className="h-3.5 w-3.5 text-[#10B981]" />
                    Hold to dictate
                  </span>
                  <span className="font-mono-code text-[11px] px-2 py-0.5 rounded bg-[#FAFAFA] border border-[#E5E7EB] text-[#111111]">
                    Alt + Space
                  </span>
                </div>
              )}
            </button>

            <span className="font-mono-code text-[11px] text-[#6B7280]">
              260 x 56px floating capsule · never steals focus from active app
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
