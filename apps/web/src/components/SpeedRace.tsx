"use client";

import { useEffect, useState } from "react";
import { RotateCcw, Play } from "lucide-react";

const RACE_TEXT =
  "Hi Alex, I reviewed the Windows installer pipeline and pushed the offline Parakeet weights check. Let us ship v0.1 after lunch and share the release notes with the team.";
const WORDS = RACE_TEXT.split(" ");

export function SpeedRace() {
  const [running, setRunning] = useState(true);
  const [elapsedMs, setElapsedMs] = useState(0);

  // Voice at 150 wpm => 2.5 words/sec; Typing at 40 wpm => 0.667 words/sec
  const voiceWords = Math.min(WORDS.length, Math.floor((elapsedMs / 1000) * 2.5));
  const typingWords = Math.min(WORDS.length, Math.floor((elapsedMs / 1000) * 0.67));

  const voiceDone = voiceWords >= WORDS.length;
  const typingDone = typingWords >= WORDS.length;

  useEffect(() => {
    if (!running || typingDone) return;
    const id = window.setInterval(() => {
      setElapsedMs((ms) => ms + 120);
    }, 120);
    return () => window.clearInterval(id);
  }, [running, typingDone]);

  const voiceFinishSec = (WORDS.length / 2.5).toFixed(1);
  const typingFinishSec = (WORDS.length / 0.67).toFixed(1);

  return (
    <section id="speed" className="py-20 border-t border-[#E5E7EB]">
      <div className="max-w-[1040px] mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="font-mono-code text-[11.5px] uppercase tracking-wider text-[#6B7280] mb-2">
              Speed Benchmark
            </p>
            <h2 className="font-display text-[40px] md:text-[48px] leading-[1.06] text-[#111111]">
              3.7x faster than typing.
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-mono-code text-[12px] px-3 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-[#111111] tabular-nums">
              {(elapsedMs / 1000).toFixed(1)}s elapsed
            </span>
            <button
              type="button"
              onClick={() => {
                setElapsedMs(0);
                setRunning(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111111] text-white text-[12.5px] font-medium hover:bg-[#262626] cursor-pointer"
            >
              {typingDone ? <RotateCcw className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              Restart Race
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Typing 40 WPM */}
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[14px] font-medium text-[#6B7280]">Keyboard Typing</span>
                <span className="font-mono-code text-[12px] px-2 py-0.5 rounded bg-[#FAFAFA] border border-[#E5E7EB] text-[#6B7280]">
                  40 wpm
                </span>
              </div>

              <div className="w-full h-1.5 rounded-full bg-[#FAFAFA] border border-[#E5E7EB] overflow-hidden mb-5">
                <div
                  className="h-full bg-[#9CA3AF] transition-all duration-150"
                  style={{ width: `${Math.round((typingWords / WORDS.length) * 100)}%` }}
                />
              </div>

              <p className="text-[14.5px] leading-relaxed text-[#6B7280] min-h-[108px]">
                {WORDS.slice(0, typingWords).join(" ")}
                {!typingDone && (
                  <span className="inline-block w-[2px] h-4 bg-[#9CA3AF] ml-1 align-middle animate-pulse" />
                )}
              </p>
            </div>

            <div className="mt-5 pt-3.5 border-t border-[#F3F4F6] flex items-center justify-between font-mono-code text-[11.5px] text-[#6B7280]">
              <span>
                {typingWords} / {WORDS.length} words
              </span>
              <span>{typingDone ? `Finished in ${typingFinishSec}s` : "Still typing..."}</span>
            </div>
          </div>

          {/* BetterWispr 150 WPM */}
          <div className="bg-white border border-[#111111] rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      voiceDone ? "bg-[#10B981]" : "bg-[#10B981] animate-pulse"
                    }`}
                  />
                  <span className="text-[14px] font-semibold text-[#111111]">
                    BetterWispr Voice
                  </span>
                </div>
                <span className="font-mono-code text-[12px] px-2 py-0.5 rounded bg-[#111111] text-white">
                  150 wpm
                </span>
              </div>

              <div className="w-full h-1.5 rounded-full bg-[#FAFAFA] border border-[#E5E7EB] overflow-hidden mb-5">
                <div
                  className="h-full bg-[#111111] transition-all duration-150"
                  style={{ width: `${Math.round((voiceWords / WORDS.length) * 100)}%` }}
                />
              </div>

              <p className="text-[14.5px] leading-relaxed text-[#111111] min-h-[108px]">
                {WORDS.slice(0, voiceWords).join(" ")}
                {!voiceDone && (
                  <span className="inline-block w-[2px] h-4 bg-[#10B981] ml-1 align-middle animate-pulse" />
                )}
              </p>
            </div>

            <div className="mt-5 pt-3.5 border-t border-[#F3F4F6] flex items-center justify-between font-mono-code text-[11.5px]">
              <span className="text-[#111111]">
                {voiceWords} / {WORDS.length} words
              </span>
              <span className={voiceDone ? "text-[#10B981] font-medium" : "text-[#6B7280]"}>
                {voiceDone ? `Done in ${voiceFinishSec}s` : "Dictating locally..."}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
