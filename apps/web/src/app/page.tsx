"use client";

import { useState } from "react";
import { Check, Download, Github } from "lucide-react";
import {
  DIRECT_EXE_URL,
  DownloadModal,
  RELEASE_TAG_URL,
  REPO_URL,
  triggerDirectDownload,
} from "@/components/DownloadModal";
import { HeroCapsuleSimulator } from "@/components/HeroCapsuleSimulator";
import { IndicatorStyles } from "@/components/IndicatorStyles";
import { HalftoneFooterArt } from "@/components/HalftoneFooterArt";
import { SpeedRace } from "@/components/SpeedRace";
import { BentoFeatures } from "@/components/BentoFeatures";
import { HistoryInsightsDemo } from "@/components/HistoryInsightsDemo";
import { SetupAndFaq } from "@/components/SetupAndFaq";
import { ControlsShowcase } from "@/components/ControlsShowcase";
import { CatMark } from "@/components/CatMark";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function HomePage() {
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);

  function handleDownloadClick() {
    triggerDirectDownload(DIRECT_EXE_URL);
    setDownloadModalOpen(true);
  }

  return (
    <div className="min-h-screen bg-canvas text-fg">
      {/* Translucent header */}
      <header className="sticky top-0 z-40 bg-canvas/80 backdrop-blur-md border-b border-fg/[0.08]">
        <div className="max-w-[1040px] mx-auto px-6 h-14 flex items-center justify-between gap-4">
          <a href="#" className="flex items-center gap-2.5">
            <CatMark size={28} tone="auto" />
            <span className="text-[15px] font-semibold tracking-tight text-fg">
              BetterWispr
            </span>
            <span className="font-mono-code text-[10.5px] px-1.5 py-0.5 rounded bg-surface-3 border border-fg/10 text-muted">
              Windows
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-[13.5px] text-muted">
            <a href="#demo" className="hover:text-fg transition-colors">
              Demo
            </a>
            <a href="#notch" className="hover:text-fg transition-colors">
              Notch
            </a>
            <a href="#speed" className="hover:text-fg transition-colors">
              Speed
            </a>
            <a href="#features" className="hover:text-fg transition-colors">
              Features
            </a>
            <a href="#controls" className="hover:text-fg transition-colors">
              Controls
            </a>
            <a href="#history" className="hover:text-fg transition-colors">
              History
            </a>
            <a href="#faq" className="hover:text-fg transition-colors">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-fg/10 text-[13px] font-medium text-fg hover:border-fg/30 transition-colors"
            >
              <Github className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">GitHub</span>
            </a>
            <button
              type="button"
              onClick={handleDownloadClick}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-fg text-canvas text-[13px] font-medium hover:opacity-90 transition-colors cursor-pointer"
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
          className="relative isolate overflow-hidden bg-canvas border-b border-fg/[0.08]"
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
                "radial-gradient(ellipse 68% 64% at 50% 44%, color-mix(in srgb, var(--site-canvas) 86%, transparent) 0%, color-mix(in srgb, var(--site-canvas) 52%, transparent) 58%, color-mix(in srgb, var(--site-canvas) 92%, transparent) 100%)",
            }}
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-canvas to-transparent" />

          <div className="max-w-[1040px] mx-auto px-6 relative z-10 pt-16 sm:pt-24 pb-24 sm:pb-32 text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface/90 backdrop-blur-md border border-fg/10 font-mono-code text-[11px] uppercase tracking-wider text-muted mb-6">
              <span className="h-2 w-2 rounded-full bg-live" />
              Free &amp; open source · Windows 10 / 11
            </div>

            <h1
              id="hero-title"
              className="font-display text-[56px] sm:text-[72px] lg:text-[84px] leading-[1.04] text-fg max-w-[780px] mx-auto"
            >
              Speak it messy.
              <br />
              <span className="text-muted">Send it clean.</span>
            </h1>

            <p className="text-[16px] sm:text-[18px] leading-relaxed text-fg-soft max-w-[560px] mx-auto mt-6">
              Hold{" "}
              <kbd className="font-mono-code text-[13px] px-1.5 py-0.5 rounded bg-surface-3 border border-fg/15 text-fg">
                Alt + Space
              </kbd>{" "}
              in any app and just talk. BetterWispr drops the ums and false starts, spells names
              your way, and pastes text styled for the app you&apos;re in. Your voice never leaves
              your PC.
            </p>

            {/* Primary Download & Winget CTAs */}
            <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleDownloadClick}
                className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-fg text-canvas text-[14px] font-semibold whitespace-nowrap shrink-0 hover:opacity-90 transition-colors cursor-pointer w-full sm:w-auto"
              >
                <Download className="h-4 w-4 shrink-0" />
                Download for Windows (.exe)
              </button>

              <a
                href={REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-surface/90 backdrop-blur-md border border-fg/15 text-fg text-[14px] font-medium whitespace-nowrap hover:border-fg/35 transition-colors w-full sm:w-auto"
              >
                <Github className="h-4 w-4 shrink-0" />
                View source on GitHub
              </a>
            </div>

            <p className="mt-4 font-mono-code text-[11.5px] text-muted">
              Apache 2.0 · Windows 10 / 11 · x64
            </p>

            <ul
              className="mt-7 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[13px] text-fg-soft"
              aria-label="Product essentials"
            >
              {["No account", "Works offline", "Notch or capsule indicator"].map((text) => (
                <li key={text} className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-live" />
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Interactive product demo: mock desktop with Notch / Capsule indicator */}
        <HeroCapsuleSimulator />

        <IndicatorStyles />
        <SpeedRace />
        <BentoFeatures />
        <ControlsShowcase />
        <HistoryInsightsDemo />
        <SetupAndFaq />

      </main>

      {/* Footer: procedural halftone dusk artwork (drawn on canvas) with the closing CTA */}
      <footer className="relative isolate overflow-hidden border-t border-fg/[0.08] bg-[#0B26D6]">
        <div className="absolute inset-0 -z-10">
          <HalftoneFooterArt />
        </div>

        <div className="max-w-[1040px] mx-auto px-6 pt-24 md:pt-32 pb-28 md:pb-10 min-h-[640px] md:min-h-[700px] flex flex-col justify-between">
          <div className="max-w-[560px]">
            <p className="font-mono-code text-[11.5px] uppercase tracking-wider text-white/75 mb-3">
              Zero accounts · Zero subscriptions · Zero cloud audio
            </p>
            <h2 className="font-display text-[48px] sm:text-[64px] leading-[1.02] text-white">
              Your words stay <span className="text-white/60">on your PC.</span>
            </h2>
            <p className="text-[16px] text-white/80 max-w-[460px] mt-5 leading-relaxed">
              Install BetterWispr for Windows in a minute. Free and open source under Apache 2.0.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={handleDownloadClick}
                className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-white text-[#0B1A8C] text-[14px] font-semibold whitespace-nowrap hover:bg-[#F2F4FF] transition-colors cursor-pointer"
              >
                <Download className="h-4 w-4 shrink-0" />
                Download for Windows (.exe)
              </button>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-white/10 backdrop-blur border border-white/30 text-white text-[14px] font-medium whitespace-nowrap hover:bg-white/20 transition-colors"
              >
                <Github className="h-4 w-4 shrink-0" />
                Star on GitHub
              </a>
            </div>
          </div>

          <div className="mt-24 flex flex-col gap-3 text-[13px] text-[#1B2380] max-w-[520px]">
            <div className="flex items-center gap-2">
              <CatMark size={20} />
              <span className="font-semibold">BetterWispr for Windows</span>
              <span aria-hidden>·</span>
              <span>Apache License 2.0</span>
            </div>
            <nav className="flex flex-wrap items-center gap-x-5 gap-y-2" aria-label="Footer">
              <a href={REPO_URL} target="_blank" rel="noreferrer" className="hover:underline underline-offset-4">
                GitHub
              </a>
              <a href={RELEASE_TAG_URL} target="_blank" rel="noreferrer" className="hover:underline underline-offset-4">
                Releases
              </a>
              <a
                href="https://github.com/opennookorg/betterwispr"
                target="_blank"
                rel="noreferrer"
                className="hover:underline underline-offset-4"
              >
                Upstream macOS project
              </a>
            </nav>
          </div>
        </div>
      </footer>

      <DownloadModal open={downloadModalOpen} onClose={() => setDownloadModalOpen(false)} />
    </div>
  );
}
