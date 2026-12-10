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
            <a
              href={RELEASES_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#F5F6FA] text-[#09090B] text-[13px] font-medium hover:bg-white transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </a>
          </div>
        </div>
      </header>

      <main>
        {/* Full-Bleed Sculptural Dark Hero (inspired by betterwispr.com 50/50 split) */}
        <section
          className="relative isolate overflow-hidden bg-[#09090B] border-b border-white/[0.08]"
          aria-labelledby="hero-title"
        >
          <div className="max-w-[1040px] mx-auto px-6 relative z-10 pt-14 pb-10 lg:flex lg:min-h-[640px] lg:items-center lg:py-20">
            <div className="max-w-[540px] text-center lg:text-left mx-auto lg:mx-0">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#111218]/90 border border-white/10 font-mono-code text-[11px] uppercase tracking-wider text-[#969BB0] mb-6">
                <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                Open source dictation for Windows
              </div>

              <h1
                id="hero-title"
                className="font-display text-[56px] sm:text-[68px] lg:text-[78px] leading-[0.98] tracking-[-0.02em] text-[#F5F6FA]"
              >
                Speak it messy.
                <br />
                Send it clean.
              </h1>

              <p className="text-[16px] sm:text-[17.5px] leading-relaxed text-[#969BB0] max-w-[460px] mx-auto lg:mx-0 mt-6">
                Hold{" "}
                <kbd className="font-mono-code text-[13px] px-1.5 py-0.5 rounded bg-[#161822] border border-white/15 text-[#F5F6FA]">
                  Alt + Space
                </kbd>{" "}
                in any app and just talk. BetterWispr drops the ums and false starts, spells names
                your way, and writes in the style you set for each app. Speech stays on your PC.
              </p>

              {/* Primary Download & Winget CTAs */}
              <div className="mt-8 flex flex-col sm:flex-row items-center lg:items-start justify-center lg:justify-start gap-3">
                <a
                  href={RELEASES_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-[#F5F6FA] text-[#09090B] text-[14px] font-semibold hover:bg-white transition-colors w-full sm:w-auto"
                >
                  <Download className="h-4 w-4" />
                  Download for Windows (.exe)
                </a>

                <button
                  type="button"
                  onClick={copyWinget}
                  className="inline-flex items-center justify-between gap-3 h-11 px-4 rounded-xl bg-[#111218]/90 border border-white/15 hover:border-white/35 transition-colors cursor-pointer w-full sm:w-auto"
                  aria-label="Copy winget install command"
                >
                  <span className="inline-flex items-center gap-2 font-mono-code text-[12.5px] text-[#F5F6FA]">
                    <Terminal className="h-3.5 w-3.5 text-[#969BB0]" />
                    {WINGET_CMD}
                  </span>
                  {copiedWinget ? (
                    <Check className="h-3.5 w-3.5 text-[#10B981]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-[#969BB0]" />
                  )}
                </button>
              </div>

              <p className="mt-4 font-mono-code text-[11.5px] text-[#6E738A]">
                Free · Apache 2.0 · Windows 10 / 11 (x64) · Tauri v2 + Rust
              </p>

              <ul
                className="mt-7 flex flex-wrap justify-center lg:justify-start gap-x-5 gap-y-2 text-[13px] text-[#D4D7E5]"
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
          </div>

          {/* Right-side museum sculpture artwork seamlessly blended into obsidian */}
          <div className="relative h-[320px] sm:h-[400px] lg:absolute lg:inset-0 lg:h-full pointer-events-none select-none">
            <img
              src="/assets/hero-statue-dark.jpg"
              alt="Classical marble sculpture with subtle acoustic wave arcs"
              className="h-full w-full object-cover object-right opacity-95"
            />
            <div className="hidden lg:block absolute inset-0 bg-gradient-to-r from-[#09090B] via-[#09090B]/65 to-transparent" />
            <div className="lg:hidden absolute inset-0 bg-gradient-to-b from-[#09090B] via-transparent to-[#09090B]" />
          </div>
        </section>

        {/* Interactive Capsule Simulator framed in dotted halftone artwork */}
        <HeroCapsuleSimulator />

        <SpeedRace />
        <BentoFeatures />
        <HistoryInsightsDemo />
        <SetupAndFaq />

        {/* Monumental Closing CTA featuring user's classical halftone colonnade artwork */}
        <section className="relative isolate overflow-hidden border-t border-white/[0.08] py-24 md:py-32 bg-[#07080D]">
          <img
            src="/assets/halftone-colonnade.jpg"
            alt=""
            aria-hidden="true"
            className="halftone-dark pointer-events-none select-none absolute inset-0 h-full w-full object-cover object-center opacity-45"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#09090B] via-[#09090B]/40 to-[#09090B]" />

          <div className="relative z-10 max-w-[720px] mx-auto px-6 text-center">
            <p className="font-mono-code text-[11.5px] uppercase tracking-wider text-[#4F7CFF] mb-3">
              Zero accounts · Zero subscriptions · Zero cloud audio
            </p>
            <h2 className="font-display text-[48px] sm:text-[62px] leading-[1.02] text-[#F5F6FA]">
              Your words stay on your PC.
            </h2>
            <p className="text-[16px] text-[#D4D7E5] max-w-[500px] mx-auto mt-5 leading-relaxed">
              Install BetterWispr for Windows in sixty seconds. Free and open source under Apache
              2.0.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <a
                href={RELEASES_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-[#F5F6FA] text-[#09090B] text-[14px] font-semibold hover:bg-white transition-colors w-full sm:w-auto"
              >
                <Download className="h-4 w-4" />
                Download for Windows (.exe)
              </a>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-[#09090B]/80 backdrop-blur-md border border-white/20 text-[#F5F6FA] text-[14px] font-medium hover:border-white/45 transition-colors w-full sm:w-auto"
              >
                <Github className="h-4 w-4" />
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
              href={RELEASES_URL}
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
    </div>
  );
}
