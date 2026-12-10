"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Code2, Download, ExternalLink, Github, X } from "lucide-react";

export const REPO_URL = "https://github.com/sumitttt4/betterwispr-win";
export const RELEASE_TAG_URL = "https://github.com/sumitttt4/betterwispr-win/releases/tag/v0.1.0";
export const DIRECT_EXE_URL =
  "https://github.com/sumitttt4/betterwispr-win/releases/download/v0.1.0/BetterWispr_0.1.0_x64-setup.exe";
export const DIRECT_MSI_URL =
  "https://github.com/sumitttt4/betterwispr-win/releases/download/v0.1.0/BetterWispr_0.1.0_x64_en-US.msi";

interface DownloadModalProps {
  open: boolean;
  onClose: () => void;
}

export function triggerDirectDownload(url: string) {
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function DownloadModal({ open, onClose }: DownloadModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="download-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[540px] rounded-2xl bg-[#111218] border border-white/[0.12] p-6 sm:p-7 shadow-[0_24px_80px_rgba(0,0,0,0.75)] text-left"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#10B981]/10 border border-[#10B981]/25 font-mono-code text-[11px] text-[#10B981]">
                <Check className="h-3.5 w-3.5" />
                Download started
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-[#969BB0] hover:text-[#F5F6FA] hover:bg-white/[0.06] cursor-pointer"
                aria-label="Close download screen"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <h2
              id="download-modal-title"
              className="font-display text-[36px] sm:text-[42px] leading-[1.06] text-[#F5F6FA] mt-4"
            >
              Thanks for trying BetterWispr.
            </h2>

            <p className="text-[14px] leading-relaxed text-[#969BB0] mt-2">
              Your Windows installer{" "}
              <span className="font-mono-code text-[12.5px] text-[#F5F6FA]">
                BetterWispr_0.1.0_x64-setup.exe
              </span>{" "}
              (4.8 MB) is downloading now.
            </p>

            {/* Quick Start Steps */}
            <ol className="mt-5 p-4 rounded-xl bg-[#09090B] border border-white/[0.08] space-y-2.5 text-[13px] text-[#D4D7E5]">
              <li className="flex items-start gap-2.5">
                <span className="font-mono-code text-[11px] text-[#4F7CFF] mt-0.5">01</span>
                <span>Run the installer and launch BetterWispr from your Start Menu.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-mono-code text-[11px] text-[#4F7CFF] mt-0.5">02</span>
                <span>Pick Notch or Capsule, then download Parakeet TDT v3 (about 640 MB) once for offline dictation.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-mono-code text-[11px] text-[#4F7CFF] mt-0.5">03</span>
                <span>
                  Hold{" "}
                  <kbd className="font-mono-code text-[11.5px] px-1.5 py-0.5 rounded bg-[#171923] border border-white/10 text-[#F5F6FA]">
                    Alt + Space
                  </kbd>{" "}
                  in any Windows app, speak, and release to paste.
                </span>
              </li>
            </ol>

            {/* Open-Source Inspection & Source Code Actions */}
            <div className="mt-5 p-4 rounded-xl bg-[#161822] border border-white/[0.08]">
              <div className="flex items-center gap-2 text-[13px] font-medium text-[#F5F6FA]">
                <Code2 className="h-4 w-4 text-[#4F7CFF]" />
                100% Open Source (Apache 2.0)
              </div>
              <p className="text-[12.5px] text-[#969BB0] mt-1 leading-relaxed">
                Verify every line of the Rust WASAPI engine, Win32 foreground detector, and Tauri v2
                build pipeline directly on GitHub.
              </p>
              <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
                <a
                  href={REPO_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#F5F6FA] text-[#09090B] text-[13px] font-semibold hover:bg-white transition-colors"
                >
                  <Github className="h-3.5 w-3.5" />
                  View Source Code
                </a>
                <a
                  href={RELEASE_TAG_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#09090B] border border-white/15 text-[#F5F6FA] text-[13px] font-medium hover:border-white/35 transition-colors"
                >
                  Release v0.1.0
                  <ExternalLink className="h-3.5 w-3.5 text-[#969BB0]" />
                </a>
              </div>
            </div>

            {/* Direct fallback links */}
            <div className="mt-5 pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3 text-[12px] text-[#969BB0]">
              <button
                type="button"
                onClick={() => triggerDirectDownload(DIRECT_EXE_URL)}
                className="inline-flex items-center gap-1.5 text-[#F5F6FA] hover:underline underline-offset-4 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Restart .exe download
              </button>
              <button
                type="button"
                onClick={() => triggerDirectDownload(DIRECT_MSI_URL)}
                className="hover:text-[#F5F6FA] underline underline-offset-4 cursor-pointer"
              >
                Download .msi installer (6.8 MB)
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
