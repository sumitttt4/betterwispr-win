"use client";

import { useState } from "react";
import { RotateCcw, Check, Copy } from "lucide-react";

const SAMPLE_RAW =
  "um so i i reviewed the pull request for the windows tray icon comma uh everything compiles cleanly and the clipboard restore works great period new paragraph ready to merge when you are";
const SAMPLE_CLEANED =
  "So I reviewed the pull request for the Windows tray icon, everything compiles cleanly and the clipboard restore works great.\n\nReady to merge when you are.";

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
    <section id="history" className="py-20 border-t border-[#E5E7EB]">
      <div className="max-w-[1040px] mx-auto px-6">
        <div className="max-w-[600px] mb-12">
          <p className="font-mono-code text-[11.5px] uppercase tracking-wider text-[#6B7280] mb-2">
            History &amp; Insights
          </p>
          <h2 className="font-display text-[40px] md:text-[48px] leading-[1.06] text-[#111111]">
            Every dictation saved locally. One click to restore the original.
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Interactive Transcript Card */}
          <div className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 flex-wrap mb-4">
                <div className="flex items-center gap-2">
                  <span className="font-mono-code text-[11px] px-2 py-0.5 rounded bg-[#FAFAFA] border border-[#E5E7EB] text-[#111111]">
                    code.exe
                  </span>
                  <span className="text-[12px] px-2 py-0.5 rounded bg-[#FAFAFA] border border-[#E5E7EB] text-[#6B7280]">
                    Work
                  </span>
                  <span className="font-mono-code text-[11px] text-[#10B981]">-6 fillers</span>
                </div>
                <span className="font-mono-code text-[11px] text-[#6B7280]">
                  154 wpm · Light cleanup
                </span>
              </div>

              <div className="p-4 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] min-h-[136px]">
                <div className="font-mono-code text-[10.5px] uppercase tracking-wider text-[#6B7280] mb-2">
                  {useOriginal ? "Original Raw Transcript" : "Cleaned Output"}
                </div>
                <p
                  className={`text-[14.5px] leading-relaxed whitespace-pre-wrap ${
                    useOriginal ? "text-[#6B7280]" : "text-[#111111]"
                  }`}
                >
                  {useOriginal ? SAMPLE_RAW : SAMPLE_CLEANED}
                </p>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-[#F3F4F6] flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setUseOriginal((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-medium border transition-colors cursor-pointer ${
                    useOriginal
                      ? "bg-[#111111] text-white border-[#111111]"
                      : "bg-white text-[#111111] border-[#E5E7EB] hover:border-[#111111]"
                  }`}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {useOriginal ? "Show Cleaned" : "Use Original"}
                </button>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAFAFA] border border-[#E5E7EB] text-[12.5px] font-medium text-[#111111] hover:border-[#111111] cursor-pointer"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-[#10B981]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>

              <span className="font-mono-code text-[11px] text-[#6B7280]">
                Stored in local SQLite DB
              </span>
            </div>
          </div>

          {/* Local Insights KPI Grid */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 flex flex-col justify-between">
              <span className="text-[12.5px] text-[#6B7280]">Average Pace</span>
              <div className="mt-4">
                <div className="font-mono-code text-[34px] leading-none font-medium text-[#111111]">
                  150
                </div>
                <div className="font-mono-code text-[11.5px] text-[#6B7280] mt-1.5">
                  words / min
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 flex flex-col justify-between">
              <span className="text-[12.5px] text-[#6B7280]">Active Streak</span>
              <div className="mt-4">
                <div className="font-mono-code text-[34px] leading-none font-medium text-[#111111]">
                  14
                </div>
                <div className="font-mono-code text-[11.5px] text-[#10B981] mt-1.5">
                  consecutive days
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 flex flex-col justify-between">
              <span className="text-[12.5px] text-[#6B7280]">Words Dictated</span>
              <div className="mt-4">
                <div className="font-mono-code text-[30px] leading-none font-medium text-[#111111]">
                  12,480
                </div>
                <div className="font-mono-code text-[11.5px] text-[#6B7280] mt-1.5">
                  3.8 hrs saved
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 flex flex-col justify-between">
              <span className="text-[12.5px] text-[#6B7280]">Fillers Cleaned</span>
              <div className="mt-4">
                <div className="font-mono-code text-[30px] leading-none font-medium text-[#10B981]">
                  942
                </div>
                <div className="font-mono-code text-[11.5px] text-[#6B7280] mt-1.5">
                  um, uh, repeats
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
