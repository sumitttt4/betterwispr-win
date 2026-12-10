"use client";

import { useState } from "react";
import { RotateCcw, Check, Copy } from "lucide-react";

const SAMPLE_RAW =
  "um so i i reviewed the pull request for the windows tray icon comma uh everything compiles cleanly and the clipboard restore works great period new paragraph ready to merge when you are";
const SAMPLE_CLEANED =
  "So I reviewed the pull request for the Windows tray icon, everything compiles cleanly and the clipboard restore works great.\n\nReady to merge when you are.";

const HEATMAP_DAYS = 7 * 18;
const HEATMAP = Array.from({ length: HEATMAP_DAYS }, (_, day) => {
  if (day >= HEATMAP_DAYS - 14) return 3 + (day % 2);
  if (day === HEATMAP_DAYS - 15) return 0;
  return ((day * 1103515245 + 12345) >>> 16) % 5;
});

const HEAT_SHADES = [
  "bg-white/[0.04]",
  "bg-[#10B981]/20",
  "bg-[#10B981]/40",
  "bg-[#10B981]/70",
  "bg-[#10B981]",
];

export function HistoryInsightsDemo() {
  const [useOriginal, setUseOriginal] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(useOriginal ? SAMPLE_RAW : SAMPLE_CLEANED);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  return (
    <section id="history" className="py-20 border-t border-white/[0.08]">
      <div className="max-w-[1040px] mx-auto px-6">
        <div className="max-w-[620px] mb-12">
          <p className="font-mono-code text-[11.5px] uppercase tracking-wider text-[#969BB0] mb-2">
            History &amp; Insights
          </p>
          <h2 className="font-display text-[40px] md:text-[50px] leading-[1.06] text-[#F5F6FA]">
            Every dictation saved locally. One click to restore the original.
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Interactive Transcript Card */}
          <div className="lg:col-span-7 bg-[#111218] border border-white/[0.08] rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 flex-wrap mb-4">
                <div className="flex items-center gap-2">
                  <span className="font-mono-code text-[11px] px-2 py-0.5 rounded bg-[#09090B] border border-white/[0.08] text-[#F5F6FA]">
                    code.exe
                  </span>
                  <span className="text-[12px] px-2 py-0.5 rounded bg-[#09090B] border border-white/[0.08] text-[#969BB0]">
                    Work
                  </span>
                  <span className="font-mono-code text-[11px] text-[#10B981]">-6 fillers</span>
                </div>
                <span className="font-mono-code text-[11px] text-[#969BB0]">
                  154 wpm · Light cleanup
                </span>
              </div>

              <div className="p-4 rounded-xl bg-[#09090B] border border-white/[0.08] min-h-[144px]">
                <div className="font-mono-code text-[10.5px] uppercase tracking-wider text-[#6E738A] mb-2">
                  {useOriginal ? "Original Raw Transcript" : "Cleaned Output"}
                </div>
                <p
                  className={`text-[14.5px] leading-relaxed whitespace-pre-wrap ${
                    useOriginal ? "text-[#969BB0]" : "text-[#F5F6FA]"
                  }`}
                >
                  {useOriginal ? SAMPLE_RAW : SAMPLE_CLEANED}
                </p>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-white/[0.06] flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setUseOriginal((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-medium border transition-colors cursor-pointer ${
                    useOriginal
                      ? "bg-[#F5F6FA] text-[#09090B] border-[#F5F6FA]"
                      : "bg-[#171923] text-[#F5F6FA] border-white/10 hover:border-white/30"
                  }`}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {useOriginal ? "Show Cleaned" : "Use Original"}
                </button>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#09090B] border border-white/10 text-[12.5px] font-medium text-[#F5F6FA] hover:border-white/30 cursor-pointer"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-[#10B981]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>

              <span className="font-mono-code text-[11px] text-[#6E738A]">
                Stored in local SQLite DB
              </span>
            </div>
          </div>

          {/* Local Insights KPI Grid + Heatmap */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-[#111218] border border-white/[0.08] rounded-2xl p-5 flex flex-col justify-between">
                <span className="text-[12.5px] text-[#969BB0]">Average Pace</span>
                <div className="mt-3">
                  <div className="font-mono-code text-[32px] leading-none font-medium text-[#F5F6FA]">
                    150
                  </div>
                  <div className="font-mono-code text-[11.5px] text-[#969BB0] mt-1.5">
                    words / min
                  </div>
                </div>
              </div>

              <div className="bg-[#111218] border border-white/[0.08] rounded-2xl p-5 flex flex-col justify-between">
                <span className="text-[12.5px] text-[#969BB0]">Active Streak</span>
                <div className="mt-3">
                  <div className="font-mono-code text-[32px] leading-none font-medium text-[#F5F6FA]">
                    14
                  </div>
                  <div className="font-mono-code text-[11.5px] text-[#10B981] mt-1.5">
                    consecutive days
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[#111218] border border-white/[0.08] rounded-2xl p-5 flex-1 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[12.5px] text-[#969BB0]">Local Dictation Activity</span>
                <span className="font-mono-code text-[11.5px] text-[#10B981]">
                  12,480 words · 942 cleaned
                </span>
              </div>
              <div
                className="grid grid-flow-col grid-rows-7 gap-1"
                aria-label="Dictation consistency heatmap"
              >
                {HEATMAP.map((level, idx) => (
                  <span
                    key={idx}
                    className={`aspect-square rounded-[2px] ${HEAT_SHADES[level]}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
