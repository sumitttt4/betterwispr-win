import { useEffect, useState } from "react";
import { Check, Download, Mic, ArrowRight, Sparkles } from "lucide-react";
import { api, isTauriRuntime, listenEvent } from "../tauriApi";
import type { RmsPayload } from "../types";
import type { AppSettings, OverlayStyle, AudioDeviceInfo, DownloadProgressEvent, ModelDescriptor } from "../types";

interface OnboardingProps {
  settings: AppSettings;
  models: ModelDescriptor[];
  onComplete: (updated: AppSettings) => void;
  onModelsChanged: (models: ModelDescriptor[]) => void;
}

export function Onboarding({
  settings,
  models,
  onComplete,
  onModelsChanged,
}: OnboardingProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [devices, setDevices] = useState<AudioDeviceInfo[]>([]);
  const [selectedDevice, setSelectedDevice] = useState(settings.inputDevice);
  const [micActive, setMicActive] = useState(false);
  const [micBars, setMicBars] = useState<number[]>(Array(12).fill(0.15));
  const [downloading, setDownloading] = useState(false);
  const [downloadPct, setDownloadPct] = useState(0);
  const [practiceRaw, setPracticeRaw] = useState(
    "um hey team i i think we should ship better whisper comma right after lunch question mark",
  );
  const [practiceClean, setPracticeClean] = useState("");
  const [micError, setMicError] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [overlayStyle, setOverlayStyle] = useState<OverlayStyle>(settings.overlayStyle ?? "capsule");
  const shortcutLabel = settings.shortcut.replace(/Control/g, "Ctrl").split("+").join(" + ");

  const parakeet = models.find((m) => m.id === "parakeet-tdt-v3") || models[0];

  useEffect(() => {
    api.listInputDevices().then(setDevices);
  }, []);

  // Real microphone level test: streams RMS bars from the selected WASAPI device.
  // (In the plain-browser preview there is no mic access, so it falls back to a demo wave.)
  useEffect(() => {
    if (!micActive) {
      setMicBars(Array(12).fill(0.15));
      return;
    }
    if (!isTauriRuntime()) {
      const timer = window.setInterval(() => {
        setMicBars((prev) =>
          prev.map((_, i) => Math.min(1, Math.max(0.14, Math.abs(Math.sin(Date.now() / 160 + i * 0.6))))),
        );
      }, 90);
      return () => window.clearInterval(timer);
    }

    let unlisten: (() => void) | undefined;
    let cancelled = false;
    setMicError(null);
    listenEvent<RmsPayload>("mictest://rms", (p) => {
      if (p.bars?.length === 12) setMicBars(p.bars);
    }).then((fn) => {
      if (cancelled) fn();
      else unlisten = fn;
    });
    api.startMicTest(selectedDevice).catch((err) => {
      setMicError(String(err));
      setMicActive(false);
    });
    return () => {
      cancelled = true;
      unlisten?.();
      api.stopMicTest();
    };
  }, [micActive, selectedDevice]);

  useEffect(() => {
    let unlisten: (() => void) | undefined;
    listenEvent<DownloadProgressEvent>("models://download-progress", (ev) => {
      if (ev.modelId === parakeet?.id) {
        setDownloadPct(Math.round(ev.percent));
      }
    }).then((fn) => {
      unlisten = fn;
    });
    return () => unlisten?.();
  }, [parakeet?.id]);

  async function handleDownloadParakeet() {
    if (!parakeet || downloading) return;
    setDownloading(true);
    setDownloadPct(4);
    setDownloadError(null);
    try {
      await api.downloadModel(parakeet.id, (ev) => setDownloadPct(Math.round(ev.percent)));
      setDownloadPct(100);
    } catch (err) {
      setDownloadError(String(err));
    } finally {
      onModelsChanged(await api.listModels());
      setDownloading(false);
    }
  }

  async function runPracticeCleanup() {
    const res = await api.testCleanup(practiceRaw, "light", "work");
    setPracticeClean(res.cleanedText);
  }

  async function finishSetup() {
    const updated = await api.updateSettings({
      ...settings,
      inputDevice: selectedDevice,
      overlayStyle,
      onboardingCompleted: true,
    });
    onComplete(updated);
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-8">
      <div className="w-full max-w-[600px] bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded-lg bg-[#111111] flex items-center justify-center">
              <div className="flex items-center gap-[2px]">
                <span className="w-[2px] h-2 bg-white rounded-full" />
                <span className="w-[2px] h-3.5 bg-white rounded-full" />
                <span className="w-[2px] h-2.5 bg-white rounded-full" />
              </div>
            </div>
            <span className="text-[15px] font-semibold tracking-tight text-[#111111]">
              BetterWispr
            </span>
          </div>

          <div className="flex items-center gap-2 font-mono-code text-[11px] text-[#6B7280]">
            {[1, 2, 3].map((n) => (
              <span
                key={n}
                className={`px-2 py-0.5 rounded border ${
                  step === n
                    ? "border-[#111111] bg-[#111111] text-white"
                    : step > n
                      ? "border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981]"
                      : "border-[#E5E7EB] bg-[#FAFAFA] text-[#6B7280]"
                }`}
              >
                0{n}
              </span>
            ))}
          </div>
        </div>

        {step === 1 && (
          <div>
            <h1 className="font-display text-[36px] leading-[1.1] text-[#111111] mb-2">
              Check your microphone
            </h1>
            <p className="text-[14px] text-[#6B7280] mb-6">
              Audio is captured directly through Windows WASAPI and processed 100% locally. Nothing leaves your PC.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-[12px] font-medium text-[#6B7280] mb-1.5">
                  Input device
                </label>
                <select
                  value={selectedDevice}
                  onChange={(e) => setSelectedDevice(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-[#FAFAFA] border border-[#E5E7EB] text-[13.5px] text-[#111111] focus:outline-none focus:border-[#111111]"
                >
                  <option value="default">System Default Microphone (WASAPI)</option>
                  {devices.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name} {d.isDefault ? "(Default)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-4 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setMicActive((v) => !v)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-[13px] font-medium border transition-colors ${
                    micActive
                      ? "bg-[#111111] text-white border-[#111111]"
                      : "bg-white text-[#111111] border-[#E5E7EB] hover:border-[#111111]"
                  }`}
                >
                  <Mic className="h-3.5 w-3.5" />
                  {micActive ? "Stop Mic Test" : "Test Microphone"}
                </button>

                <div className="flex items-center gap-1 h-7">
                  {micBars.map((b, i) => (
                    <span
                      key={i}
                      className={`w-[3px] rounded-full transition-all duration-75 ${
                        micActive ? "bg-[#10B981]" : "bg-[#D1D5DB]"
                      }`}
                      style={{ height: `${Math.round(b * 24)}px` }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {micError && (
              <p className="mt-3 text-[12.5px] text-[#B91C1C]">{micError}</p>
            )}

            <div className="mt-8 flex items-center justify-between">
              <button
                type="button"
                onClick={finishSetup}
                className="text-[13px] text-[#6B7280] hover:text-[#111111]"
              >
                Skip onboarding
              </button>
              <button
                type="button"
                onClick={() => {
                  setMicActive(false);
                  setStep(2);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#111111] text-white text-[13.5px] font-medium hover:bg-[#262626]"
              >
                Continue
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {step === 2 && parakeet && (
          <div>
            <h1 className="font-display text-[36px] leading-[1.1] text-[#111111] mb-2">
              Download local speech engine
            </h1>
            <p className="text-[14px] text-[#6B7280] mb-6">
              Parakeet TDT v3 runs fast on Windows CPUs with live partial captions and 25 languages.
            </p>

            <div className="p-5 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h2 className="text-[15px] font-semibold text-[#111111]">{parakeet.name}</h2>
                    <span className="font-mono-code text-[10.5px] px-2 py-0.5 rounded bg-white border border-[#E5E7EB] text-[#111111]">
                      Recommended
                    </span>
                  </div>
                  <p className="text-[13px] text-[#6B7280]">{parakeet.description}</p>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-4 font-mono-code text-[11.5px] text-[#6B7280]">
                <span>Disk: {parakeet.diskSizeMb} MB</span>
                <span>RAM: {parakeet.ramUsageMb} MB</span>
                <span>{parakeet.languages}</span>
              </div>

              <div className="mt-5">
                {parakeet.installed ? (
                  <div className="inline-flex items-center gap-2 text-[13px] font-medium text-[#10B981]">
                    <Check className="h-4 w-4" />
                    Installed and ready offline
                  </div>
                ) : downloading ? (
                  <div className="space-y-2">
                    <div className="flex justify-between font-mono-code text-[11.5px] text-[#6B7280]">
                      <span>Downloading weights...</span>
                      <span>{downloadPct}%</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-[#E5E7EB] overflow-hidden">
                      <div
                        className="h-full bg-[#111111] transition-all duration-150"
                        style={{ width: `${downloadPct}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleDownloadParakeet}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#111111] text-white text-[13px] font-medium hover:bg-[#262626]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download Parakeet TDT v3 ({parakeet.diskSizeMb} MB)
                  </button>
                )}
                {downloadError && !downloading && (
                  <p className="mt-3 text-[12.5px] text-[#B91C1C]">
                    Download failed: {downloadError}. You can retry later from Dashboard → Models.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-8 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-[13px] text-[#6B7280] hover:text-[#111111]"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#111111] text-white text-[13.5px] font-medium hover:bg-[#262626]"
              >
                Next: Practice Shortcut
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <h1 className="font-display text-[36px] leading-[1.1] text-[#111111] mb-2">
              Hold <span className="font-mono-code text-[24px] px-2 py-0.5 rounded-md bg-[#FAFAFA] border border-[#E5E7EB]">{shortcutLabel}</span> to speak
            </h1>
            <p className="text-[14px] text-[#6B7280] mb-6">
              Hold the shortcut in any Windows app, speak naturally, and release to paste cleaned text. Test the Light cleanup engine below.
            </p>

            <div className="mb-5">
              <div className="text-[12px] font-medium text-[#6B7280] mb-2">Where should the listening indicator appear?</div>
              <div className="grid grid-cols-2 gap-2.5">
                {(
                  [
                    { id: "notch", title: "Notch", desc: "Top of screen, expands as you talk" },
                    { id: "capsule", title: "Capsule", desc: "Floating pill above the taskbar" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={overlayStyle === opt.id}
                    onClick={() => setOverlayStyle(opt.id)}
                    className={`h-full flex flex-col justify-start text-left p-3 rounded-xl border transition-colors ${
                      overlayStyle === opt.id
                        ? "border-[#111111] bg-[#FAFAFA]"
                        : "border-[#E5E7EB] hover:border-[#D1D5DB]"
                    }`}
                  >
                    <div className="relative w-full h-10 rounded-md bg-[#F3F4F6] overflow-hidden mb-2">
                      {opt.id === "notch" ? (
                        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-14 h-3 bg-[#050505] rounded-b-md" />
                      ) : (
                        <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-12 h-3 bg-[#111111] rounded-full" />
                      )}
                    </div>
                    <div className="text-[13px] font-medium text-[#111111]">{opt.title}</div>
                    <div className="text-[11.5px] text-[#6B7280]">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <textarea
                value={practiceRaw}
                onChange={(e) => setPracticeRaw(e.target.value)}
                rows={3}
                className="w-full p-3.5 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] text-[13.5px] text-[#111111] focus:outline-none focus:border-[#111111] resize-none"
                placeholder="Click here, hold Alt + Space, or type messy dictated speech..."
              />

              <div className="flex items-center justify-between">
                <span className="text-[12px] text-[#6B7280]">
                  Strips fillers, repeats, and spoken commands like &quot;comma&quot; or &quot;scratch that&quot;.
                </span>
                <button
                  type="button"
                  onClick={runPracticeCleanup}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-[12.5px] font-medium text-[#111111] hover:border-[#111111]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Preview Cleanup
                </button>
              </div>

              {practiceClean && (
                <div className="p-3.5 rounded-xl bg-white border border-[#10B981]/40 text-[13.5px] text-[#111111]">
                  <div className="text-[11px] font-mono-code uppercase tracking-wider text-[#10B981] mb-1">
                    Cleaned Output
                  </div>
                  {practiceClean}
                </div>
              )}
            </div>

            <div className="mt-8 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="text-[13px] text-[#6B7280] hover:text-[#111111]"
              >
                Back
              </button>
              <button
                type="button"
                onClick={finishSetup}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#111111] text-white text-[13.5px] font-medium hover:bg-[#262626]"
              >
                Open Dashboard
                <Check className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
