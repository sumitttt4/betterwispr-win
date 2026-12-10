"use client";

import { useState } from "react";
import { Check, Copy, Download, Github, Terminal } from "lucide-react";
import {
  DIRECT_EXE_URL,
  DownloadModal,
  RELEASE_TAG_URL,
  REPO_URL,
  triggerDirectDownload,
} from "@/components/DownloadModal";
import { HeroCapsuleSimulator } from "@/components/HeroCapsuleSimulator";
import { SpeedRace } from "@/components/SpeedRace";
import { BentoFeatures } from "@/components/BentoFeatures";
import { HistoryInsightsDemo } from "@/components/HistoryInsightsDemo";
import { SetupAndFaq } from "@/components/SetupAndFaq";

const WINGET_CMD = "winget install BetterWispr";

export default function HomePage() {
  const [copiedWinget, setCopiedWinget] = useState(false);
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);

  function handleDownloadClick() {
    triggerDirectDownload(DIRECT_EXE_URL);
    setDownloadModalOpen(true);
  }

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
    <div className="min-h-screen bg-[#09090B] text-[#F5F6FA]">
      {/* Translucent Dark Header */}
      <header className="sticky top-0 z-40 bg-[#09090B]/80 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-[1040px] mx-auto px-6 h-15 flex items-center justify-between gap-4">
          <a href="#" className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded-lg bg-[#F5F6FA] flex items-center justify-center relative">
              <div className="flex items-center gap-[2px]">
                <span className="w-[2px] h-2 bg-[#09090B] rounded-full" />
                <span className="w-[2px] h-3.5 bg-[#09090B] rounded-full" />
                <span className="w-[2px] h-2.5 bg-[#09090B] rounded-full" />
              </div>
              <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-[#10B981] border border-[#09090B]" />
            </div>
            <span className="text-[15px] font-semibold tracking-tight text-[#F5F6FA]">
              BetterWispr
            </span>
            <span className="font-mono-code text-[10.5px] px-1.5 py-0.5 rounded bg-[#161822] border border-white/10 text-[#969BB0]">
              Windows
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-[13.5px] text-[#969BB0]">
            <a href="#demo" className="hover:text-[#F5F6FA] transition-colors">
              Demo
            </a>
            <a href="#speed" className="hover:text-[#F5F6FA] transition-colors">
              Speed
            </a>
            <a href="#features" className="hover:text-[#F5F6FA] transition-colors">
              Features
            </a>
            <a href="#history" className="hover:text-[#F5F6FA] transition-colors">
              History
            </a>
            <a href="#faq" className="hover:text-[#F5F6FA] transition-colors">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111218] border border-white/10 text-[13px] font-medium text-[#F5F6FA] hover:border-white/30 transition-colors"
            >
              <Github className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">GitHub</span>
            </a>
            <button
              type="button"
              onClick={handleDownloadClick}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#F5F6FA] text-[#09090B] text-[13px] font-medium hover:bg-white transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Centered Editorial Dark Hero with Classical Halftone Colonnade */}
        <section
          className="relative isolate overflow-hidden bg-[#09090B] border-b border-white/[0.08]"
          aria-labelledby="hero-title"
        >
          {/* User's classical halftone colonnade artwork in dark-mode cobalt printmaking */}
          <img
            src="/assets/halftone-colonnade.jpg"
            alt=""
            aria-hidden="true"
            className="halftone-dark pointer-events-none select-none absolute inset-0 h-full w-full object-cover object-center opacity-50"
          />
          {/* Radial obsidian vignette keeping center typography razor-sharp and bottom edge seamless */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 68% 64% at 50% 44%, rgba(9,9,11,0.86) 0%, rgba(9,9,11,0.52) 58%, rgba(9,9,11,0.92) 100%)",
            }}
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#09090B] to-transparent" />

          <div className="max-w-[1040px] mx-auto px-6 relative z-10 py-20 sm:py-28 lg:py-32 text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#111218]/90 backdrop-blur-md border border-white/10 font-mono-code text-[11px] uppercase tracking-wider text-[#969BB0] mb-6">
              <span className="h-2 w-2 rounded-full bg-[#10B981]" />
              Open source dictation for Windows
            </div>

            <h1
              id="hero-title"
              className="font-display text-[56px] sm:text-[72px] lg:text-[84px] leading-[1.0] tracking-[-0.02em] text-[#F5F6FA] max-w-[780px] mx-auto"
            >
              Speak it messy.
              <br />
              Send it clean.
            </h1>

            <p className="text-[16px] sm:text-[18px] leading-relaxed text-[#D4D7E5] max-w-[560px] mx-auto mt-6">
              Hold{" "}
              <kbd className="font-mono-code text-[13px] px-1.5 py-0.5 rounded bg-[#161822] border border-white/15 text-[#F5F6FA]">
                Alt + Space
              </kbd>{" "}
              in any app and just talk. BetterWispr drops the ums and false starts, spells names
              your way, and writes in the style you set for each app. Speech stays on your PC.
            </p>

            {/* Primary Download & Winget CTAs */}
            <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleDownloadClick}
                className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-[#F5F6FA] text-[#09090B] text-[14px] font-semibold whitespace-nowrap shrink-0 hover:bg-white transition-colors cursor-pointer w-full sm:w-auto"
              >
                <Download className="h-4 w-4 shrink-0" />
                Download for Windows (.exe)
              </button>

              <button
                type="button"
                onClick={copyWinget}
                className="inline-flex items-center justify-between gap-3 h-11 px-4 rounded-xl bg-[#111218]/90 backdrop-blur-md border border-white/15 hover:border-white/35 whitespace-nowrap shrink-0 transition-colors cursor-pointer w-full sm:w-auto"
                aria-label="Copy winget install command"
              >
                <span className="inline-flex items-center gap-2 font-mono-code text-[12.5px] text-[#F5F6FA] whitespace-nowrap">
                  <Terminal className="h-3.5 w-3.5 text-[#969BB0] shrink-0" />
                  {WINGET_CMD}
                </span>
                {copiedWinget ? (
                  <Check className="h-3.5 w-3.5 text-[#10B981] shrink-0" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-[#969BB0] shrink-0" />
                )}
              </button>
            </div>

            <p className="mt-4 font-mono-code text-[11.5px] text-[#969BB0]">
              Free · Apache 2.0 · Windows 10 / 11 (x64) · Tauri v2 + Rust
            </p>

            <ul
              className="mt-7 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[13px] text-[#D4D7E5]"
              aria-label="Product essentials"
            >
              {["No account", "Local speech models", "Meeting notes built in"].map((text) => (
                <li key={text} className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-[#10B981]" />
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Interactive Capsule Simulator framed in dotted halftone artwork */}
        <HeroCapsuleSimulator />

        <SpeedRace />
        <BentoFeatures />
        <HistoryInsightsDemo />
        <SetupAndFaq />

        {/* Closing CTA Band */}
        <section className="relative isolate overflow-hidden border-t border-white/[0.08] py-20 md:py-28 bg-[#0B0C11]">
          <div className="max-w-[720px] mx-auto px-6 text-center">
            <p className="font-mono-code text-[11.5px] uppercase tracking-wider text-[#4F7CFF] mb-3">
              Zero accounts · Zero subscriptions · Zero cloud audio
            </p>
            <h2 className="font-display text-[48px] sm:text-[60px] leading-[1.02] text-[#F5F6FA]">
              Your words stay on your PC.
            </h2>
            <p className="text-[16px] text-[#969BB0] max-w-[500px] mx-auto mt-5 leading-relaxed">
              Install BetterWispr for Windows in sixty seconds. Free and open source under Apache
              2.0.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleDownloadClick}
                className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-[#F5F6FA] text-[#09090B] text-[14px] font-semibold whitespace-nowrap hover:bg-white transition-colors cursor-pointer w-full sm:w-auto"
              >
                <Download className="h-4 w-4 shrink-0" />
                Download for Windows (.exe)
              </button>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-[#111218] border border-white/15 text-[#F5F6FA] text-[14px] font-medium whitespace-nowrap hover:border-white/35 transition-colors w-full sm:w-auto"
              >
                <Github className="h-4 w-4 shrink-0" />
                Star on GitHub
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/[0.08] bg-[#09090B] py-10">
        <div className="max-w-[1040px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-[#969BB0]">
          <div className="flex items-center gap-2">
            <span className="font-medium text-[#F5F6FA]">BetterWispr for Windows</span>
            <span>·</span>
            <span>Apache License 2.0</span>
          </div>
          <div className="flex items-center gap-5">
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#F5F6FA] transition-colors"
            >
              GitHub
            </a>
            <a
              href={RELEASE_TAG_URL}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#F5F6FA] transition-colors"
            >
              Releases (.exe / .msi)
            </a>
            <a
              href="https://github.com/opennookorg/betterwispr"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#F5F6FA] transition-colors"
            >
              Upstream macOS Reference
            </a>
          </div>
        </div>
      </footer>

      <DownloadModal open={downloadModalOpen} onClose={() => setDownloadModalOpen(false)} />
    </div>
  );
}
