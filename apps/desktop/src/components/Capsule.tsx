import { useEffect, useState } from "react";
import { Check, AlertCircle } from "lucide-react";
import { listenEvent, type DictationStatusPayload, type RmsPayload } from "../tauriApi";

const DEFAULT_BARS = Array.from({ length: 12 }, () => 0.14);

export function Capsule() {
  const [status, setStatus] = useState<DictationStatusPayload>({
    phase: "listening",
    partialText: "",
    message: null,
  });
  const [bars, setBars] = useState<number[]>(DEFAULT_BARS);
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    document.documentElement.classList.add("capsule-mode");
    let unlistenRms: (() => void) | undefined;
    let unlistenStatus: (() => void) | undefined;

    listenEvent<RmsPayload>("dictation://rms", (payload) => {
      if (payload.bars && payload.bars.length === 12) {
        setBars(payload.bars);
      }
      setElapsedMs(payload.elapsedMs || 0);
    }).then((fn) => {
      unlistenRms = fn;
    });

    listenEvent<DictationStatusPayload>("dictation://status", (payload) => {
      setStatus(payload);
      if (payload.phase === "idle") {
        setBars(DEFAULT_BARS);
        setElapsedMs(0);
      }
    }).then((fn) => {
      unlistenStatus = fn;
    });

    return () => {
      document.documentElement.classList.remove("capsule-mode");
      unlistenRms?.();
      unlistenStatus?.();
    };
  }, []);

  const seconds = (elapsedMs / 1000).toFixed(1);

  return (
    <div className="h-screen w-screen flex items-center justify-center bg-transparent select-none p-1">
      <div
        className="w-[252px] h-[48px] rounded-full bg-[#FFFFFF] border border-[#E5E7EB] shadow-[0_6px_24px_rgba(17,17,17,0.12)] px-4 flex items-center justify-between gap-3"
        data-tauri-drag-region
      >
        {status.phase === "listening" && (
          <>
            <div className="flex items-center gap-2 shrink-0">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-60" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#10B981]" />
              </span>
            </div>

            {status.partialText ? (
              <p className="text-[12px] text-[#111111] truncate flex-1 font-medium">
                {status.partialText}
              </p>
            ) : (
              <div className="flex items-center justify-center gap-[3px] h-6 flex-1" aria-label="Live audio waveform">
                {bars.map((level, idx) => (
                  <span
                    key={idx}
                    className="w-[3px] rounded-full bg-[#111111] transition-[height] duration-75"
                    style={{
                      height: `${Math.max(4, Math.round(level * 22))}px`,
                      opacity: 0.35 + level * 0.65,
                    }}
                  />
                ))}
              </div>
            )}

            <span className="font-mono-code text-[11px] text-[#6B7280] tabular-nums shrink-0">
              {seconds}s
            </span>
          </>
        )}

        {status.phase === "transcribing" && (
          <div className="flex items-center justify-center gap-2.5 w-full">
            <span className="h-3.5 w-3.5 rounded-full border-[1.75px] border-[#E5E7EB] border-t-[#111111] animate-spin" />
            <span className="text-[12.5px] font-medium text-[#111111]">
              Transcribing locally...
            </span>
          </div>
        )}

        {status.phase === "copied" && (
          <div className="flex items-center justify-center gap-2 w-full">
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#10B981]/15 text-[#10B981]">
              <Check className="h-3 w-3 stroke-[2.5]" />
            </span>
            <span className="text-[12px] font-medium text-[#111111]">
              Copied to clipboard
            </span>
          </div>
        )}

        {status.phase === "error" && (
          <div className="flex items-center gap-2 w-full overflow-hidden">
            <AlertCircle className="h-3.5 w-3.5 text-[#111111] shrink-0" />
            <span className="text-[11.5px] text-[#6B7280] truncate">
              {status.message || "Dictation failed"}
            </span>
          </div>
        )}

        {status.phase === "idle" && (
          <div className="flex items-center justify-between w-full">
            <span className="text-[12px] text-[#6B7280]">Ready</span>
            <span className="font-mono-code text-[11px] px-2 py-0.5 rounded bg-[#FAFAFA] border border-[#E5E7EB] text-[#111111]">
              Alt + Space
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
