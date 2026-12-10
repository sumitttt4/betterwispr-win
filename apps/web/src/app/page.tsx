"use client";

import { useState } from "react";
import { Check, Copy, Download, Github, Terminal } from "lucide-react";
import { HeroCapsuleSimulator } from "@/components/HeroCapsuleSimulator";
import { SpeedRace } from "@/components/SpeedRace";
import { BentoFeatures } from "@/components/BentoFeatures";
import { HistoryInsightsDemo } from "@/components/HistoryInsightsDemo";
import { SetupAndFaq } from "@/components/SetupAndFaq";

const REPO_URL = "https://github.com/sumitttt4/betterwispr-win";
const RELEASES_URL = "https://github.com/sumitttt4/betterwispr-win/releases/latest";
const WINGET_CMD = "winget install BetterWispr";

export default function HomePage() {
  const [copiedWinget, setCopiedWinget] = useState(false);

  async function copyWinget() {
    try {
      await navigator.clipboard.writeText(WINGET_CMD);
    } catch {
      // Clipboard API unavailable
    }
    setCopiedWinget(true);
    window.setTimeout(() => setCopiedWinget(false), 1800);
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#111111]">
      {/* Minimal Header */}
      <header className="sticky top-0 z-30 bg-[#FAFAFA]/90 backdrop-blur-md border-b border-[#E5E7EB]">
        <div className="max-w-[1040px] mx-auto px-6 h-15 flex items-center justify-between gap-4">
          <a href="#" className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded-lg bg-[#111111] flex items-center justify-center relative">
              <div className="flex items-center gap-[2px]">
                <span className="w-[2px] h-2 bg-white rounded-full" />
                <span className="w-[2px] h-3.5 bg-white rounded-full" />
                <span className="w-[2px] h-2.5 bg-white rounded-full" />
              </div>
              <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-[#10B981] border border-white" />
            </div>
            <span className="text-[15px] font-semibold tracking-tight text-[#111111]">
              BetterWispr
            </span>
            <span className="font-mono-code text-[10.5px] px-1.5 py-0.5 rounded bg-white border border-[#E5E7EB] text-[#6B7280]">
              Windows
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-[13.5px] text-[#6B7280]">
            <a href="#speed" className="hover:text-[#111111] transition-colors">
              Speed
            </a>
            <a href="#features" className="hover:text-[#111111] transition-colors">
              Features
            </a>
            <a href="#history" className="hover:text-[#111111] transition-colors">
              History
            </a>
            <a href="#faq" className="hover:text-[#111111] transition-colors">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-[13px] font-medium text-[#111111] hover:border-[#111111] transition-colors"
            >
              <Github className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">GitHub</span>
            </a>
            <a
              href={RELEASES_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#111111] text-white text-[13px] font-medium hover:bg-[#262626] transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main>
        <section className="pt-16 pb-20 md:pt-24 md:pb-24">
          <div className="max-w-[1040px] mx-auto px-6 text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#E5E7EB] font-mono-code text-[11.5px] text-[#6B7280] mb-6">
              <span className="h-2 w-2 rounded-full bg-[#10B981]" />
              Apache 2.0 · 100% Offline on Windows · Zero Accounts
            </div>

            <h1 className="font-display text-[56px] sm:text-[72px] md:text-[84px] leading-[0.98] tracking-[-0.02em] text-[#111111] max-w-[780px] mx-auto">
              Speak it messy. Send it clean.
            </h1>

            <p className="text-[16px] md:text-[18px] leading-relaxed text-[#6B7280] max-w-[580px] mx-auto mt-6">
              Free, open-source offline voice dictation for Windows. Hold{" "}
              <kbd className="font-mono-code text-[13px] px-1.5 py-0.5 rounded bg-white border border-[#E5E7EB] text-[#111111]">
                Alt + Space
              </kbd>{" "}
              in any app, speak naturally, and release to paste clean, app-styled text with zero
              audio leaving your PC.
            </p>

            {/* Primary Download & Winget CTAs */}
            <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3">
              <a
                href={RELEASES_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-[#111111] text-white text-[14px] font-medium hover:bg-[#262626] transition-colors w-full sm:w-auto"
              >
                <Download className="h-4 w-4" />
                Download for Windows (.exe)
              </a>

              <button
                type="button"
                onClick={copyWinget}
                className="inline-flex items-center justify-between gap-3 h-11 px-4 rounded-xl bg-white border border-[#E5E7EB] hover:border-[#111111] transition-colors cursor-pointer w-full sm:w-auto"
                aria-label="Copy winget install command"
              >
                <span className="inline-flex items-center gap-2 font-mono-code text-[12.5px] text-[#111111]">
                  <Terminal className="h-3.5 w-3.5 text-[#6B7280]" />
                  {WINGET_CMD}
                </span>
                {copiedWinget ? (
                  <Check className="h-3.5 w-3.5 text-[#10B981]" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-[#6B7280]" />
                )}
              </button>
            </div>

            <div className="mt-4 flex items-center justify-center gap-4 font-mono-code text-[11.5px] text-[#6B7280]">
              <span>Windows 10 / 11 (x64)</span>
              <span>·</span>
              <span>Tauri v2 + Rust</span>
              <span>·</span>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="text-[#111111] hover:underline underline-offset-4"
              >
                View source on GitHub
              </a>
            </div>

            {/* Interactive Capsule Simulator */}
            <HeroCapsuleSimulator />
          </div>
        </section>

        <SpeedRace />
        <BentoFeatures />
        <HistoryInsightsDemo />
        <SetupAndFaq />
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E5E7EB] bg-white py-10">
        <div className="max-w-[1040px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-[#6B7280]">
          <div className="flex items-center gap-2">
            <span className="font-medium text-[#111111]">BetterWispr for Windows</span>
            <span>·</span>
            <span>Apache License 2.0</span>
          </div>
          <div className="flex items-center gap-5">
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#111111] transition-colors"
            >
              GitHub
            </a>
            <a
              href={RELEASES_URL}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#111111] transition-colors"
            >
              Releases (.exe / .msi)
            </a>
            <a
              href="https://github.com/opennookorg/betterwispr"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#111111] transition-colors"
            >
              Upstream macOS Reference
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
