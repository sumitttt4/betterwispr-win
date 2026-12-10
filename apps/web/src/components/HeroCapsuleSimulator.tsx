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
    spokenChunks: ["um grabbing coffee", "in five minutes", "uh want anything", "question mark"],
    cleaned: "grabbing coffee in five minutes, want anything?",
    removedFillers: 2,
    wpm: 156,
  },
];

type SimPhase = "idle" | "listening" | "transcribing" | "pasted";
export type IndicatorStyle = "notch" | "capsule";

const EASE = [0.32, 0.72, 0, 1] as const;

function useWaveBars(active: boolean) {
  const [bars, setBars] = useState<number[]>(Array(12).fill(0.18));
  useEffect(() => {
    if (!active) {
      setBars(Array(12).fill(0.16));
      return;
    }
    const id = window.setInterval(() => {
      setBars((prev) =>
        prev.map((_, i) => {
          const centerBias = 1 - (Math.abs(i - 5.5) / 7.5) * 0.3;
          return Math.max(0.14, Math.min(1, (0.2 + Math.random() * 0.8) * centerBias));
        }),
      );
    }, 100);
    return () => window.clearInterval(id);
  }, [active]);
  return bars;
}

function Bars({ bars, max = 18 }: { bars: number[]; max?: number }) {
  return (
    <div className="flex items-center justify-center gap-[3px]">
      {bars.map((level, idx) => (
        <span
          key={idx}
          className="w-[3px] rounded-full bg-white transition-[height] duration-75"
          style={{ height: `${Math.max(4, Math.round(level * max))}px`, opacity: 0.35 + level * 0.65 }}
        />
      ))}
    </div>
  );
}

function LiveDot() {
  return (
    <span className="relative flex h-2 w-2 shrink-0">
      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-60" />
      <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10B981]" />
    </span>
  );
}

/** The indicator itself, shared by the notch and capsule renderings. */
function IndicatorContent({
  phase,
  bars,
  elapsed,
  appName,
  compact,
}: {
  phase: SimPhase;
  bars: number[];
  elapsed: number;
  appName: string;
  compact?: boolean;
}) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={phase}
        initial={{ opacity: 0, filter: "blur(4px)" }}
        animate={{ opacity: 1, filter: "blur(0px)" }}
        exit={{ opacity: 0, filter: "blur(4px)" }}
        transition={{ duration: 0.18 }}
        className="flex items-center justify-between gap-3 w-full"
      >
        {phase === "listening" && (
          <>
            <span className="flex items-center gap-2 shrink-0">
              <LiveDot />
              {!compact && <span className="text-[11px] text-white/55">{appName}</span>}
            </span>
            <Bars bars={bars} />
            <span className="font-mono-code text-[11px] text-white/55 tabular-nums shrink-0">
              {elapsed.toFixed(1)}s
            </span>
          </>
        )}
        {phase === "transcribing" && (
          <span className="flex items-center justify-center gap-2 w-full text-[12px] font-medium text-white">
            <span className="h-3 w-3 rounded-full border-[1.75px] border-white/20 border-t-white animate-spin" />
            Cleaning up…
          </span>
        )}
        {phase === "pasted" && (
          <span className="flex items-center justify-center gap-2 w-full text-[12px] font-medium text-white">
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#10B981] text-black">
              <Check className="h-3 w-3 stroke-[3]" />
            </span>
            Pasted into {appName}
          </span>
        )}
        {phase === "idle" && (
          <span className="flex items-center justify-between w-full">
            <span className="flex items-center gap-2 text-[11.5px] text-white/65">
              <Mic className="h-3 w-3 text-[#10B981]" />
              Hold to dictate
            </span>
            <span className="font-mono-code text-[10.5px] px-1.5 py-0.5 rounded bg-white/10 text-white">
              Alt + Space
            </span>
          </span>
        )}
      </motion.div>
    </AnimatePresence>
  );
}

const NOTCH_W: Record<SimPhase, number> = { idle: 236, listening: 330, transcribing: 220, pasted: 250 };
const NOTCH_H: Record<SimPhase, number> = { idle: 34, listening: 42, transcribing: 36, pasted: 36 };

export function HeroCapsuleSimulator() {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [indicator, setIndicator] = useState<IndicatorStyle>("notch");
  const [phase, setPhase] = useState<SimPhase>("idle");
  const [chunkIndex, setChunkIndex] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [userInteracted, setUserInteracted] = useState(false);

  const phaseRef = useRef<SimPhase>("idle");
  const holdActiveRef = useRef(false);
  const scenario = SCENARIOS[scenarioIdx];
  const bars = useWaveBars(phase === "listening");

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
    window.setTimeout(() => setPhase("pasted"), 560);
  }, []);

  // Keyboard: Alt + Space (works in most browsers; on Windows the browser may grab Alt+Space,
  // so the on-screen pill is always available too).
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.code === "Space") {
        e.preventDefault();
        setUserInteracted(true);
        if (!e.repeat) startHolding();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if ((e.code === "Space" || e.key === "Alt") && holdActiveRef.current) {
        e.preventDefault();
        stopHolding();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [startHolding, stopHolding]);

  // Auto-play a demo loop until the visitor interacts, so the first screen shows the product working.
  useEffect(() => {
    if (userInteracted) return;
    const timers: number[] = [];
    const run = () => {
      timers.push(window.setTimeout(() => startHolding(), 900));
      timers.push(window.setTimeout(() => stopHolding(), 900 + 3000));
      timers.push(
        window.setTimeout(() => {
          setPhase("idle");
          setChunkIndex(0);
          setScenarioIdx((i) => (i + 1) % SCENARIOS.length);
        }, 900 + 3000 + 2600),
      );
    };
    run();
    const loop = window.setInterval(run, 900 + 3000 + 2700);
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.clearInterval(loop);
    };
  }, [userInteracted, startHolding, stopHolding]);

  useEffect(() => {
    if (phase !== "listening") return;
    const tick = window.setInterval(() => setElapsedSec((s) => Number((s + 0.1).toFixed(1))), 100);
    const chunk = window.setInterval(
      () => setChunkIndex((idx) => Math.min(scenario.spokenChunks.length, idx + 1)),
      560,
    );
    return () => {
      window.clearInterval(tick);
      window.clearInterval(chunk);
    };
  }, [phase, scenario.spokenChunks.length]);

  const takeOver = () => {
    if (!userInteracted) {
      setUserInteracted(true);
      holdActiveRef.current = false;
      setPhase("idle");
      setChunkIndex(0);
    }
  };

  const partialTranscript = scenario.spokenChunks.slice(0, chunkIndex).join(" ");

  const holdHandlers = {
    onMouseDown: () => {
      takeOver();
      startHolding();
    },
    onMouseUp: stopHolding,
    onMouseLeave: () => {
      if (holdActiveRef.current) stopHolding();
    },
    onTouchStart: (e: React.TouchEvent) => {
      e.preventDefault();
      takeOver();
      startHolding();
    },
    onTouchEnd: (e: React.TouchEvent) => {
      e.preventDefault();
      stopHolding();
    },
  };

  return (
    <section id="demo" className="relative z-10 -mt-10 sm:-mt-16 pb-16 md:pb-24">
      <div className="max-w-[1040px] mx-auto px-4 sm:px-6">
        {/* Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-4">
          <div
            role="radiogroup"
            aria-label="Indicator style"
            className="inline-flex items-center p-1 rounded-full bg-[#111218]/90 backdrop-blur border border-white/10"
          >
            {(["notch", "capsule"] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                role="radio"
                aria-checked={indicator === opt}
                onClick={() => setIndicator(opt)}
                className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-medium transition-colors cursor-pointer ${
                  indicator === opt ? "bg-[#F5F6FA] text-[#09090B]" : "text-[#969BB0] hover:text-[#F5F6FA]"
                }`}
              >
                {opt === "notch" ? "Notch" : "Capsule"}
              </button>
            ))}
          </div>
          <p className="text-[12.5px] text-[#969BB0] text-center">
            Press and hold the indicator
            <span className="hidden sm:inline">
              {" "}
              or{" "}
              <kbd className="font-mono-code text-[11.5px] px-1.5 py-0.5 rounded bg-[#171923] border border-white/10 text-[#F5F6FA]">
                Alt + Space
              </kbd>
            </span>{" "}
            to try it.
          </p>
        </div>

        {/* Mock Windows desktop */}
        <div className="relative rounded-[22px] p-[1px] bg-gradient-to-b from-white/20 via-white/[0.06] to-white/[0.02] shadow-[0_40px_120px_-30px_rgba(255,255,255,0.08),0_24px_64px_rgba(0,0,0,0.6)]">
          <div className="relative rounded-[21px] overflow-hidden bg-[#0B0C12]">
            {/* Wallpaper */}
            <div
              aria-hidden
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(120% 80% at 50% -10%, rgba(255,255,255,0.07) 0%, rgba(11,12,18,0) 60%), radial-gradient(70% 60% at 100% 100%, rgba(16,185,129,0.06) 0%, rgba(11,12,18,0) 60%)",
              }}
            />

            <div className="relative h-[430px] sm:h-[440px] flex flex-col">
              {/* Notch indicator, hanging from the top edge */}
              <div className="relative flex justify-center h-[48px] shrink-0">
                <AnimatePresence>
                  {indicator === "notch" && (
                    <motion.button
                      type="button"
                      {...holdHandlers}
                      aria-label="Hold to simulate dictation"
                      initial={{ y: -50 }}
                      animate={{ y: 0, width: NOTCH_W[phase], height: NOTCH_H[phase] }}
                      exit={{ y: -50 }}
                      transition={{ duration: 0.45, ease: EASE }}
                      className="notch relative bg-black text-white px-4 flex items-center cursor-pointer select-none shadow-[0_10px_30px_rgba(0,0,0,0.5)]"
                    >
                      <span aria-hidden className="notch-ear notch-ear-left" />
                      <span aria-hidden className="notch-ear notch-ear-right" />
                      <IndicatorContent
                        phase={phase}
                        bars={bars}
                        elapsed={elapsedSec}
                        appName={scenario.appName}
                      />
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>

              {/* App window */}
              <div className="flex-1 px-4 sm:px-10 pb-4">
                <div className="h-full max-w-[720px] mx-auto rounded-xl bg-[#111218]/95 border border-white/[0.09] overflow-hidden flex flex-col shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
                  <div className="px-4 py-2.5 bg-[#161822] border-b border-white/[0.07] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-1">
                      {SCENARIOS.map((sc, idx) => (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => {
                            setUserInteracted(true);
                            holdActiveRef.current = false;
                            setScenarioIdx(idx);
                            setPhase("idle");
                            setChunkIndex(0);
                            setElapsedSec(0);
                          }}
                          className={`px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors cursor-pointer ${
                            idx === scenarioIdx
                              ? "bg-white/10 text-[#F5F6FA]"
                              : "text-[#969BB0] hover:text-[#F5F6FA]"
                          }`}
                        >
                          {sc.appName}
                        </button>
                      ))}
                    </div>
                    <div className="hidden sm:flex items-center gap-2 font-mono-code text-[11px] text-[#969BB0]">
                      <span>{scenario.appExe}</span>
                      <span className="text-white/20">/</span>
                      <span className="text-[#F5F6FA]">{scenario.style}</span>
                    </div>
                  </div>

                  <div className="flex-1 p-5 sm:p-7 flex flex-col gap-3 text-left">
                    <div className="flex items-center justify-between text-[12px] text-[#969BB0] min-h-[18px]">
                      <span>
                        {phase === "listening"
                          ? "Listening on-device…"
                          : phase === "transcribing"
                            ? `Removing fillers, applying ${scenario.style} style…`
                            : phase === "pasted"
                              ? `${scenario.wpm} wpm · ${scenario.removedFillers} fillers removed`
                              : "What you say"}
                      </span>
                      {phase === "pasted" && (
                        <span className="inline-flex items-center gap-1 font-mono-code text-[11px] text-[#10B981]">
                          <Check className="h-3 w-3" />
                          Clean
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-h-[96px] p-4 rounded-lg bg-[#09090B] border border-white/[0.07] text-[15px] sm:text-[16px] leading-relaxed text-[#F5F6FA]">
                      <AnimatePresence mode="wait">
                        {phase === "idle" && (
                          <motion.span key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-[#6E738A]">
                            &ldquo;{scenario.spokenChunks.join(" ")}&rdquo;
                          </motion.span>
                        )}
                        {phase === "listening" && (
                          <motion.span key="listening" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-[#969BB0]">
                            {partialTranscript}
                            <span className="inline-block w-1.5 h-4 bg-[#10B981] ml-1 align-middle animate-pulse" />
                          </motion.span>
                        )}
                        {phase === "transcribing" && (
                          <motion.span key="transcribing" initial={{ opacity: 0 }} animate={{ opacity: 0.5 }} exit={{ opacity: 0 }} className="text-[#969BB0] line-through decoration-white/20">
                            {scenario.spokenChunks.join(" ")}
                          </motion.span>
                        )}
                        {phase === "pasted" && (
                          <motion.span key="pasted" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="whitespace-pre-wrap font-medium">
                            {scenario.cleaned}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                </div>
              </div>

              {/* Capsule indicator, floating above the taskbar */}
              <div className="relative h-[64px] shrink-0 flex items-start justify-center">
                <AnimatePresence>
                  {indicator === "capsule" && (
                    <motion.button
                      type="button"
                      {...holdHandlers}
                      aria-label="Hold to simulate dictation"
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0, scale: phase === "listening" ? 1.03 : 1 }}
                      exit={{ opacity: 0, y: 16 }}
                      transition={{ duration: 0.35, ease: EASE }}
                      className={`w-[260px] h-[46px] rounded-full bg-[#141519]/95 backdrop-blur border px-4 flex items-center cursor-pointer select-none ${
                        phase === "listening"
                          ? "border-[#10B981]/70 shadow-[0_0_28px_rgba(16,185,129,0.25)]"
                          : "border-white/15 shadow-[0_10px_28px_rgba(0,0,0,0.5)]"
                      }`}
                    >
                      <IndicatorContent phase={phase} bars={bars} elapsed={elapsedSec} appName={scenario.appName} compact />
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>

              {/* Taskbar */}
              <div className="absolute bottom-0 inset-x-0 h-[14px] bg-white/[0.04] border-t border-white/[0.06]" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
