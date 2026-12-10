import { useEffect, useState } from "react";
import { AlertCircle, Check, ClipboardCheck } from "lucide-react";
import { api, listenEvent, type DictationStatusPayload, type RmsPayload } from "../tauriApi";
import type { AppSettings, OverlayStyle } from "../types";

const BAR_COUNT = 12;
const DEFAULT_BARS = Array.from({ length: BAR_COUNT }, () => 0.14);

function formatShortcut(shortcut: string) {
  return shortcut.replace(/Control/g, "Ctrl").split("+").join(" + ");
}

function formatApp(exe?: string | null) {
  if (!exe || exe === "unknown.exe") return null;
  const base = exe.replace(/\.exe$/i, "");
  return base.charAt(0).toUpperCase() + base.slice(1);
}

/**
 * Always-on-top dictation overlay. Rendered in a transparent, frameless, non-focusable window
 * that Rust sizes and positions per style:
 *  - capsule: 260x56 pill near the bottom of the active monitor
 *  - notch:   Dynamic-Island-style pill hanging from the top edge (window 400x84)
 */
export function Capsule() {
  const [status, setStatus] = useState<DictationStatusPayload>({
    phase: "idle",
    partialText: "",
    message: null,
  });
  const [bars, setBars] = useState<number[]>(DEFAULT_BARS);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [style, setStyle] = useState<OverlayStyle>("capsule");
  const [shortcut, setShortcut] = useState("Alt+Space");
  const [showPartials, setShowPartials] = useState(true);

  useEffect(() => {
    document.documentElement.classList.add("capsule-mode");
    const unlisteners: Array<() => void> = [];

    const applySettings = (s: AppSettings) => {
      setStyle(s.overlayStyle ?? "capsule");
      setShortcut(s.shortcut);
      setShowPartials(s.showCapsulePartials);
    };
    api.getSettings().then(applySettings).catch(() => {});

    listenEvent<AppSettings>("settings://updated", applySettings).then((fn) => unlisteners.push(fn));

    listenEvent<RmsPayload>("dictation://rms", (payload) => {
      if (payload.bars && payload.bars.length === BAR_COUNT) {
        setBars(payload.bars);
      }
      setElapsedMs(payload.elapsedMs || 0);
    }).then((fn) => unlisteners.push(fn));

    listenEvent<DictationStatusPayload>("dictation://status", (payload) => {
      setStatus(payload);
      if (payload.phase !== "listening") {
        setBars(DEFAULT_BARS);
      }
      if (payload.phase === "listening" && !payload.partialText) {
        setElapsedMs(0);
      }
    }).then((fn) => unlisteners.push(fn));

    return () => {
      document.documentElement.classList.remove("capsule-mode");
      unlisteners.forEach((fn) => fn());
    };
  }, []);

  const props: OverlayContentProps = {
    status,
    bars,
    seconds: (elapsedMs / 1000).toFixed(1),
    shortcut: formatShortcut(shortcut),
    partial: showPartials ? status.partialText : "",
  };

  return style === "notch" ? <NotchOverlay {...props} /> : <CapsuleOverlay {...props} />;
}

interface OverlayContentProps {
  status: DictationStatusPayload;
  bars: number[];
  seconds: string;
  shortcut: string;
  partial: string;
}

function Waveform({ bars, color, maxHeight }: { bars: number[]; color: string; maxHeight: number }) {
  return (
    <div className="flex items-center justify-center gap-[3px]" aria-label="Live audio waveform">
      {bars.map((level, idx) => (
        <span
          key={idx}
          className="w-[3px] rounded-full transition-[height] duration-75"
          style={{
            height: `${Math.max(4, Math.round(level * maxHeight))}px`,
            opacity: 0.35 + level * 0.65,
            backgroundColor: color,
          }}
        />
      ))}
    </div>
  );
}

function LiveDot() {
  return (
    <span className="relative flex h-2.5 w-2.5 shrink-0">
      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-60" />
      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#10B981]" />
    </span>
  );
}

// ---------------------------------------------------------------- Capsule (bottom pill)

function CapsuleOverlay({ status, bars, seconds, shortcut, partial }: OverlayContentProps) {
  return (
    <div className="h-screen w-screen flex items-center justify-center bg-transparent select-none p-1">
      <div
        className="w-[252px] h-[48px] rounded-full bg-[#111111]/95 border border-white/10 shadow-[0_8px_28px_rgba(0,0,0,0.28)] px-4 flex items-center justify-between gap-3 text-white"
        data-tauri-drag-region
      >
        {status.phase === "listening" && (
          <>
            <LiveDot />
            {partial ? (
              <p className="text-[12px] truncate flex-1 font-medium">{partial}</p>
            ) : (
              <div className="flex-1">
                <Waveform bars={bars} color="#FFFFFF" maxHeight={22} />
              </div>
            )}
            <span className="font-mono-code text-[11px] text-white/55 tabular-nums shrink-0">
              {seconds}s
            </span>
          </>
        )}

        {status.phase === "transcribing" && (
          <div className="flex items-center justify-center gap-2.5 w-full">
            <span className="h-3.5 w-3.5 rounded-full border-[1.75px] border-white/20 border-t-white animate-spin" />
            <span className="text-[12.5px] font-medium">Transcribing locally…</span>
          </div>
        )}

        {status.phase === "pasted" && (
          <div className="flex items-center justify-center gap-2 w-full">
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#10B981] text-[#0A0A0A]">
              <Check className="h-3 w-3 stroke-[3]" />
            </span>
            <span className="text-[12px] font-medium">
              Pasted{formatApp(status.appExe) ? ` into ${formatApp(status.appExe)}` : ""}
            </span>
          </div>
        )}

        {status.phase === "copied" && (
          <div className="flex items-center justify-center gap-2 w-full">
            <ClipboardCheck className="h-3.5 w-3.5 text-[#10B981]" />
            <span className="text-[12px] font-medium">Copied — press Ctrl + V</span>
          </div>
        )}

        {status.phase === "error" && (
          <div className="flex items-center gap-2 w-full overflow-hidden" title={status.message || ""}>
            <AlertCircle className="h-3.5 w-3.5 text-[#F87171] shrink-0" />
            <span className="text-[11.5px] text-white/75 truncate">
              {status.message || "Dictation failed"}
            </span>
          </div>
        )}

        {status.phase === "idle" && (
          <div className="flex items-center justify-between w-full">
            <span className="text-[12px] text-white/60">Ready</span>
            <span className="font-mono-code text-[11px] px-2 py-0.5 rounded bg-white/10 border border-white/10">
              {shortcut}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Notch (top, Dynamic-Island)

const NOTCH_SIZES: Record<DictationStatusPayload["phase"], { w: number; h: number }> = {
  idle: { w: 236, h: 38 },
  listening: { w: 340, h: 46 },
  transcribing: { w: 260, h: 40 },
  pasted: { w: 260, h: 40 },
  copied: { w: 300, h: 40 },
  error: { w: 360, h: 46 },
};

function NotchOverlay({ status, bars, seconds, shortcut, partial }: OverlayContentProps) {
  const size = NOTCH_SIZES[status.phase] ?? NOTCH_SIZES.idle;
  const app = formatApp(status.appExe);

  return (
    <div className="h-screen w-screen flex justify-center items-start bg-transparent select-none overflow-hidden">
      <div
        className="notch-shape relative bg-[#050505] text-white flex items-center justify-between gap-3 px-5 shadow-[0_10px_30px_rgba(0,0,0,0.35)]"
        style={{
          width: size.w,
          height: size.h,
          transition:
            "width 420ms cubic-bezier(0.32, 0.72, 0, 1), height 420ms cubic-bezier(0.32, 0.72, 0, 1)",
        }}
      >
        {/* Concave "ears" so the pill melts into the top edge of the screen like a hardware notch */}
        <span aria-hidden className="notch-ear notch-ear-left" />
        <span aria-hidden className="notch-ear notch-ear-right" />

        {status.phase === "listening" && (
          <>
            <div className="flex items-center gap-2 shrink-0">
              <LiveDot />
              {app && <span className="text-[11px] text-white/55 max-w-[72px] truncate">{app}</span>}
            </div>
            {partial ? (
              <p className="text-[12px] truncate flex-1 font-medium text-center">{partial}</p>
            ) : (
              <div className="flex-1">
                <Waveform bars={bars} color="#FFFFFF" maxHeight={20} />
              </div>
            )}
            <span className="font-mono-code text-[11px] text-white/55 tabular-nums shrink-0">
              {seconds}s
            </span>
          </>
        )}

        {status.phase === "transcribing" && (
          <div className="flex items-center justify-center gap-2.5 w-full">
            <span className="h-3 w-3 rounded-full border-[1.75px] border-white/20 border-t-white animate-spin" />
            <span className="text-[12px] font-medium">Transcribing…</span>
          </div>
        )}

        {status.phase === "pasted" && (
          <div className="flex items-center justify-center gap-2 w-full">
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#10B981] text-[#050505]">
              <Check className="h-3 w-3 stroke-[3]" />
            </span>
            <span className="text-[12px] font-medium">{app ? `Pasted into ${app}` : "Pasted"}</span>
          </div>
        )}

        {status.phase === "copied" && (
          <div className="flex items-center justify-center gap-2 w-full">
            <ClipboardCheck className="h-3.5 w-3.5 text-[#10B981]" />
            <span className="text-[12px] font-medium">Copied — press Ctrl + V</span>
          </div>
        )}

        {status.phase === "error" && (
          <div className="flex items-center gap-2 w-full overflow-hidden" title={status.message || ""}>
            <AlertCircle className="h-3.5 w-3.5 text-[#F87171] shrink-0" />
            <span className="text-[11.5px] text-white/75 truncate">
              {status.message || "Dictation failed"}
            </span>
          </div>
        )}

        {status.phase === "idle" && (
          <div className="flex items-center justify-between w-full">
            <span className="flex items-center gap-2 text-[11.5px] text-white/60">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
              Ready
            </span>
            <span className="font-mono-code text-[10.5px] px-1.5 py-0.5 rounded bg-white/10">
              {shortcut}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
