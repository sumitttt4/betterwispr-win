import { useEffect, useRef, useState } from "react";
import { Check, ImagePlus, Keyboard, Pipette, X } from "lucide-react";
import { api } from "../tauriApi";
import type { AppSettings, OverlayStyle, OverlayTheme } from "../types";
import { ACCENT_PRESETS, PET_PRESETS, contrastText, formatShortcut, shortcutFromEvent } from "../customization";
import { OverlayPill, type OverlayLook } from "./Capsule";

type Phase = "idle" | "listening" | "transcribing" | "pasted";
const DEMO_CYCLE: { phase: Phase; ms: number }[] = [
  { phase: "idle", ms: 1400 },
  { phase: "listening", ms: 2600 },
  { phase: "transcribing", ms: 1100 },
  { phase: "pasted", ms: 1500 },
];

/** Animated, self-running preview of the overlay on a mock screen. */
export function OverlayPreview({ look, shortcut, compact }: { look: OverlayLook; shortcut: string; compact?: boolean }) {
  const [idx, setIdx] = useState(1);
  const [bars, setBars] = useState<number[]>(Array(12).fill(0.2));
  const [elapsed, setElapsed] = useState(0);
  const phase = DEMO_CYCLE[idx].phase;

  useEffect(() => {
    const t = window.setTimeout(() => setIdx((i) => (i + 1) % DEMO_CYCLE.length), DEMO_CYCLE[idx].ms);
    return () => window.clearTimeout(t);
  }, [idx]);

  useEffect(() => {
    if (phase !== "listening") {
      setElapsed(0);
      return;
    }
    const start = Date.now();
    const t = window.setInterval(() => {
      const now = Date.now();
      setElapsed(now - start);
      setBars((prev) => prev.map((_, i) => Math.min(1, 0.18 + Math.abs(Math.sin(now / 170 + i * 0.7)) * 0.8)));
    }, 80);
    return () => window.clearInterval(t);
  }, [phase]);

  const notch = look.style === "notch";
  return (
    <div
      className={`relative w-full ${compact ? "h-[132px]" : "h-[168px]"} rounded-xl overflow-hidden border border-line`}
      style={{
        background: look.theme === "dark"
          ? "linear-gradient(160deg,#E7E5E4 0%,#D6D3D1 100%)"
          : "linear-gradient(160deg,#3F3F46 0%,#18181B 100%)",
      }}
      aria-label="Overlay preview"
    >
      {/* fake app window */}
      <div className={`absolute left-6 right-6 ${notch ? "top-12" : "top-5"} bottom-14 rounded-lg ${look.theme === "dark" ? "bg-white/70" : "bg-white/10"}`}>
        <div className="p-3 space-y-1.5">
          <div className={`h-1.5 w-1/3 rounded ${look.theme === "dark" ? "bg-black/10" : "bg-surface/15"}`} />
          <div className={`h-1.5 w-2/3 rounded ${look.theme === "dark" ? "bg-black/10" : "bg-surface/15"}`} />
          <div className={`h-1.5 w-1/2 rounded ${look.theme === "dark" ? "bg-black/10" : "bg-surface/15"}`} />
        </div>
      </div>
      {!notch && <div className="absolute bottom-0 inset-x-0 h-[10px] bg-black/25" />}
      <div className={`absolute left-1/2 ${notch ? "top-0" : "bottom-[18px]"}`} style={{ transform: `translateX(-50%) scale(${compact ? 0.78 : 0.9})`, transformOrigin: notch ? "top center" : "bottom center" }}>
        <OverlayPill
          look={look}
          phase={phase}
          bars={bars}
          seconds={(elapsed / 1000).toFixed(1)}
          shortcut={formatShortcut(shortcut)}
          appExe="slack.exe"
        />
      </div>
    </div>
  );
}

/** Click, then press any combo. Global shortcuts are paused while recording so the old one doesn't fire. */
const DEFAULT_SUGGESTIONS = ["Alt+Space", "Control+Space", "Control+Shift+Space", "F8", "Alt+KeyD"];

export function ShortcutRecorder({
  value,
  onChange,
  suggestions = DEFAULT_SUGGESTIONS,
  allowClear = false,
}: {
  value: string;
  onChange: (shortcut: string) => void;
  suggestions?: string[];
  /** Adds an "Off" chip and shows "Off" for an empty value. */
  allowClear?: boolean;
}) {
  const [recording, setRecording] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!recording) return;
    let wasPaused = false;
    api.getShortcutsPaused().then((p) => {
      wasPaused = p;
      if (!p) api.setShortcutsPaused(true);
    });

    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === "Escape") {
        setRecording(false);
        return;
      }
      const combo = shortcutFromEvent(e);
      if (combo) {
        setHint(null);
        setRecording(false);
        onChangeRef.current(combo);
      } else if (!["Control", "Alt", "Shift", "Meta"].includes(e.key)) {
        setHint("Add Ctrl, Alt or Win (or use F1–F24) so normal typing still works.");
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      if (!wasPaused) api.setShortcutsPaused(false);
    };
  }, [recording]);

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          setHint(null);
          setRecording((r) => !r);
        }}
        onBlur={() => setRecording(false)}
        className={`w-full h-10 px-3 rounded-lg border flex items-center justify-between gap-3 text-left transition-colors ${
          recording ? "border-ink bg-surface ring-4 ring-black/5" : "border-line bg-canvas hover:border-ink"
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <Keyboard className="h-4 w-4 text-muted shrink-0" />
          {recording ? (
            <span className="text-[13px] text-ink">Press your new shortcut… <span className="text-faint">(Esc to cancel)</span></span>
          ) : (
            <span className="font-mono-code text-[12.5px] text-ink truncate">{value ? formatShortcut(value) : "Off"}</span>
          )}
        </span>
        <span className="text-[11.5px] text-muted shrink-0">{recording ? "Listening" : "Change"}</span>
      </button>
      {hint && <p className="mt-1.5 text-[12px] text-warn">{hint}</p>}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {allowClear && (
          <button
            type="button"
            onClick={() => onChange("")}
            className={`px-2 py-0.5 rounded-md border text-[11px] ${
              value === "" ? "border-ink bg-ink text-on-ink" : "border-line bg-surface text-ink-soft hover:border-ink"
            }`}
          >
            Off
          </button>
        )}
        {suggestions.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onChange(s)}
            className={`px-2 py-0.5 rounded-md border font-mono-code text-[11px] ${
              value === s ? "border-ink bg-ink text-on-ink" : "border-line bg-surface text-ink-soft hover:border-ink"
            }`}
          >
            {formatShortcut(s)}
          </button>
        ))}
      </div>
    </div>
  );
}

type LookPatch = Partial<Pick<AppSettings, "overlayStyle" | "overlayTheme" | "accentColor" | "pet" | "petImage">>;

/** Reads an image file and downscales it to a 96px square PNG data URL (center-cropped). */
async function fileToPetImage(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Couldn't read that image."));
      el.src = url;
    });
    const size = 96;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - side) / 2;
    const sy = (img.naturalHeight - side) / 2;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Style, theme, accent color and pet pickers. */
export function AppearancePicker({ look, onChange }: { look: OverlayLook; onChange: (patch: LookPatch) => void }) {
  const [customPet, setCustomPet] = useState("");
  const isPresetAccent = ACCENT_PRESETS.includes(look.accent.toUpperCase());
  const isPresetPet = look.pet === "" || PET_PRESETS.some((p) => p.emoji === look.pet);
  const [imageError, setImageError] = useState<string | null>(null);
  const hasImage = !!look.petImage;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4">
        <Field label="Position">
          <Segmented<OverlayStyle>
            value={look.style}
            options={[
              { id: "notch", label: "Notch (top)" },
              { id: "capsule", label: "Capsule (bottom)" },
            ]}
            onChange={(v) => onChange({ overlayStyle: v })}
          />
        </Field>
        <Field label="Theme">
          <Segmented<OverlayTheme>
            value={look.theme}
            options={[
              { id: "dark", label: "Dark" },
              { id: "light", label: "Light" },
            ]}
            onChange={(v) => onChange({ overlayTheme: v })}
          />
        </Field>
      </div>

      <Field label="Accent color">
        <div className="flex flex-wrap items-center gap-2">
          {ACCENT_PRESETS.map((c) => {
            const selected = look.accent.toUpperCase() === c;
            return (
              <button
                key={c}
                type="button"
                aria-label={`Accent ${c}`}
                aria-pressed={selected}
                onClick={() => onChange({ accentColor: c })}
                className={`h-7 w-7 rounded-full border flex items-center justify-center transition-transform hover:scale-110 ${
                  selected ? "ring-2 ring-offset-2 ring-offset-surface ring-ink" : ""
                } ${c === "#FFFFFF" ? "border-line-strong" : "border-transparent"}`}
                style={{ backgroundColor: c }}
              >
                {selected && <Check className="h-3.5 w-3.5" style={{ color: contrastText(c) }} />}
              </button>
            );
          })}
          <label
            className={`relative h-7 pl-2 pr-2.5 rounded-full border flex items-center gap-1.5 cursor-pointer text-[12px] ${
              !isPresetAccent ? "border-ink" : "border-line hover:border-ink"
            }`}
            title="Pick any color"
          >
            <span className="h-4 w-4 rounded-full border border-black/10" style={{ backgroundColor: look.accent }} />
            <Pipette className="h-3.5 w-3.5 text-muted" />
            <span className="font-mono-code text-[11px]">{look.accent.toUpperCase()}</span>
            <input
              type="color"
              value={look.accent}
              onChange={(e) => onChange({ accentColor: e.target.value.toUpperCase() })}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
          </label>
        </div>
      </Field>

      <Field label="Pet buddy" hint="Lives in your overlay and reacts while you talk.">
        <div className="grid grid-cols-9 gap-1.5">
          <PetButton selected={!hasImage && look.pet === ""} onClick={() => onChange({ pet: "", petImage: "" })} label="None">
            <span className="text-[11px] text-muted">None</span>
          </PetButton>
          {PET_PRESETS.map((p) => (
            <PetButton key={p.emoji} selected={!hasImage && look.pet === p.emoji} onClick={() => onChange({ pet: p.emoji, petImage: "" })} label={p.name}>
              <span className="text-[20px] leading-none">{p.emoji}</span>
            </PetButton>
          ))}
        </div>
        <div className="mt-2.5 flex items-center gap-2">
          <input
            value={customPet || (!isPresetPet ? look.pet : "")}
            onChange={(e) => setCustomPet(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && customPet.trim()) onChange({ pet: firstGrapheme(customPet.trim()), petImage: "" });
            }}
            placeholder="Any emoji: 🦦 🐉 🦩 🐳 🌵 👾  (Win + . opens the emoji panel)"
            className="flex-1 h-9 px-3 rounded-lg bg-canvas border border-line text-[13px] focus:outline-none focus:border-ink"
          />
          <button
            type="button"
            disabled={!customPet.trim()}
            onClick={() => onChange({ pet: firstGrapheme(customPet.trim()), petImage: "" })}
            className="h-9 px-3 rounded-lg bg-ink text-on-ink text-[12.5px] font-medium disabled:opacity-40"
          >
            Use
          </button>
        </div>
        <div className="mt-2.5 flex items-center gap-2.5">
          <label
            className={`h-9 pl-2 pr-3 rounded-lg border flex items-center gap-2 cursor-pointer text-[12.5px] font-medium ${
              hasImage ? "border-ink bg-canvas" : "border-line hover:border-ink"
            }`}
          >
            {hasImage ? (
              <img src={look.petImage} alt="" className="h-6 w-6 rounded-full object-cover" />
            ) : (
              <ImagePlus className="h-4 w-4 text-muted" />
            )}
            {hasImage ? "Change picture" : "Upload your own pet picture"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="sr-only"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                try {
                  setImageError(null);
                  onChange({ petImage: await fileToPetImage(file) });
                } catch (err) {
                  setImageError(err instanceof Error ? err.message : "Couldn't use that image.");
                }
              }}
            />
          </label>
          {hasImage && (
            <button
              type="button"
              onClick={() => onChange({ petImage: "" })}
              className="h-9 px-2.5 rounded-lg border border-line text-[12px] text-muted hover:text-ink hover:border-ink flex items-center gap-1"
            >
              <X className="h-3.5 w-3.5" /> Remove
            </button>
          )}
          <span className="text-[11.5px] text-faint">Cropped to a circle; your real cat works great.</span>
        </div>
        {imageError && <p className="mt-1.5 text-[12px] text-danger">{imageError}</p>}
      </Field>
    </div>
  );
}

function firstGrapheme(s: string): string {
  const Seg = (Intl as unknown as { Segmenter?: new (l?: string, o?: { granularity: string }) => { segment(s: string): Iterable<{ segment: string }> } }).Segmenter;
  if (Seg) {
    for (const part of new Seg(undefined, { granularity: "grapheme" }).segment(s)) return part.segment;
  }
  return Array.from(s).slice(0, 2).join("");
}

function PetButton({ selected, onClick, label, children }: { selected: boolean; onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={selected}
      onClick={onClick}
      className={`h-10 rounded-lg border flex items-center justify-center transition-colors ${
        selected ? "border-ink bg-canvas" : "border-line bg-surface hover:border-faint"
      }`}
    >
      {children}
    </button>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1.5 gap-3">
        <span className="text-[12px] font-medium text-ink-soft">{label}</span>
        {hint && <span className="text-[11.5px] text-faint truncate">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex p-0.5 rounded-lg bg-subtle border border-line">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={`flex-1 h-8 rounded-md text-[12.5px] font-medium transition-colors ${
            value === o.id ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-5 w-9 rounded-full transition-colors shrink-0 ${checked ? "bg-ink" : "bg-line-strong"}`}
    >
      <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-surface shadow transition-all ${checked ? "left-[18px]" : "left-0.5"}`} />
    </button>
  );
}

/** Light / Dark / System picker for the main window. */
export function AppThemePicker({ value, onChange }: { value: AppSettings["appTheme"]; onChange: (v: AppSettings["appTheme"]) => void }) {
  return (
    <Segmented<AppSettings["appTheme"]>
      value={value ?? "system"}
      options={[
        { id: "system", label: "Match Windows" },
        { id: "light", label: "Light" },
        { id: "dark", label: "Dark" },
      ]}
      onChange={onChange}
    />
  );
}
