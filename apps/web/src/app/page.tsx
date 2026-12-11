"use client";

import { useState } from "react";
import { Check, Download, Github } from "lucide-react";
import { DownloadModal, REPO_URL, triggerDirectDownload } from "@/components/DownloadModal";
import { useLatestRelease } from "@/lib/release";
import { HeroCapsuleSimulator } from "@/components/HeroCapsuleSimulator";
import { CoreFeatures } from "@/components/CoreFeatures";
import { SetupAndFaq } from "@/components/SetupAndFaq";
import { CatMark } from "@/components/CatMark";
import { ThemeToggle } from "@/components/ThemeToggle";
import { WindowsLogo } from "@/components/WindowsLogo";

export default function HomePage() {
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);
  const release = useLatestRelease();

  function handleDownloadClick() {
    triggerDirectDownload(release.exeUrl);
    setDownloadModalOpen(true);
  }

  return (
    <div className="min-h-screen bg-canvas text-fg flex flex-col">
      {/* Minimal sticky header */}
      <header className="sticky top-0 z-40 bg-canvas/85 backdrop-blur-md border-b border-fg/[0.08]">
        <div className="max-w-[1040px] mx-auto px-6 h-14 flex items-center justify-between gap-4">
          <a href="#" className="flex items-center gap-2.5">
            <CatMark size={26} tone="auto" />
            <span className="text-[15px] font-semibold tracking-tight text-fg">
              BetterWispr
            </span>
            <WindowsLogo className="h-3.5 w-3.5 ml-0.5" />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-[13.5px] text-muted">
            <a href="#demo" className="hover:text-fg transition-colors">
              Demo
            </a>
            <a href="#features" className="hover:text-fg transition-colors">
              Features
            </a>
            <a href="#faq" className="hover:text-fg transition-colors">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2">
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

      <main className="flex-1">
        {/* Clean, focused hero */}
        <section className="bg-canvas" aria-labelledby="hero-title">
          <div className="max-w-[1040px] mx-auto px-6 pt-14 sm:pt-20 pb-10 sm:pb-12 text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface border border-fg/10 font-mono-code text-[11px] uppercase tracking-wider text-muted mb-6">
              <span className="h-2 w-2 rounded-full bg-live" />
              Free &amp; open source · Windows 10 / 11
            </div>

            <h1
              id="hero-title"
              className="font-display text-[48px] sm:text-[66px] lg:text-[74px] leading-[1.04] text-fg max-w-[740px] mx-auto"
            >
              Speak it messy.
              <br />
              <span className="text-muted">Send it clean.</span>
            </h1>

            <p className="text-[15.5px] sm:text-[17px] leading-relaxed text-fg-soft max-w-[520px] mx-auto mt-5">
              Hold{" "}
              <kbd className="font-mono-code text-[12.5px] px-1.5 py-0.5 rounded bg-surface-3 border border-fg/15 text-fg">
                Alt + Space
              </kbd>{" "}
              in any app and talk. BetterWispr removes fillers, formats text for the app you&apos;re
              in, and keeps every word on your PC.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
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
                className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-surface border border-fg/15 text-fg text-[14px] font-medium whitespace-nowrap hover:border-fg/35 transition-colors w-full sm:w-auto"
              >
                <Github className="h-4 w-4 shrink-0" />
                View source on GitHub
              </a>
            </div>

            <ul
              className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[12.5px] text-muted"
              aria-label="Product essentials"
            >
              {["No account", "Works 100% offline", "Apache 2.0 · x64"].map((text) => (
                <li key={text} className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-live" />
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Interactive product demo: mock desktop with Notch / Capsule indicator */}
        <HeroCapsuleSimulator />

        {/* Core features + 3-step summary */}
        <CoreFeatures />

        {/* Compact FAQ */}
        <SetupAndFaq />
      </main>

      {/* Clean closing CTA & restrained footer */}
      <footer className="border-t border-fg/[0.08] bg-canvas">
        <div className="max-w-[1040px] mx-auto px-6 py-14 sm:py-16">
          <div className="rounded-2xl bg-surface border border-fg/[0.08] p-7 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-[480px]">
              <p className="font-mono-code text-[11px] uppercase tracking-wider text-muted mb-2">
                Zero accounts · Zero subscriptions · Zero cloud audio
              </p>
              <h2 className="font-display text-[32px] sm:text-[40px] leading-[1.06] text-fg">
                Your words stay <span className="text-muted">on your PC.</span>
              </h2>
              <p className="text-[14px] text-muted mt-2.5 leading-relaxed">
                Install BetterWispr for Windows in under a minute. Free and open source under Apache 2.0.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleDownloadClick}
                className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-fg text-canvas text-[13.5px] font-semibold whitespace-nowrap hover:opacity-90 transition-colors cursor-pointer"
              >
                <Download className="h-4 w-4 shrink-0" />
                Download (.exe)
              </button>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-canvas border border-fg/15 text-fg text-[13.5px] font-medium whitespace-nowrap hover:border-fg/35 transition-colors"
              >
                <Github className="h-4 w-4 shrink-0" />
                Star on GitHub
              </a>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-fg/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[13px] text-muted">
            <div className="flex items-center gap-2">
              <CatMark size={20} tone="auto" />
              <span className="font-medium text-fg">BetterWispr for Windows</span>
              <span aria-hidden>·</span>
              <span>Apache License 2.0</span>
            </div>

            <nav className="flex flex-wrap items-center gap-x-5 gap-y-2" aria-label="Footer">
              <a href={REPO_URL} target="_blank" rel="noreferrer" className="hover:text-fg transition-colors">
                GitHub
              </a>
              <a href={release.tagUrl} target="_blank" rel="noreferrer" className="hover:text-fg transition-colors">
                Releases
              </a>
              <a
                href={`${REPO_URL}/issues`}
                target="_blank"
                rel="noreferrer"
                className="hover:text-fg transition-colors"
              >
                Issues
              </a>
              <a
                href="https://github.com/opennookorg/betterwispr"
                target="_blank"
                rel="noreferrer"
                className="hover:text-fg transition-colors"
              >
                Upstream macOS
              </a>
            </nav>
          </div>
        </div>
      </footer>

      <DownloadModal open={downloadModalOpen} onClose={() => setDownloadModalOpen(false)} />
    </div>
  );
}
