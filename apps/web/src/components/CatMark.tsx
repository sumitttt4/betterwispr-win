/**
 * BetterWispr mark: a happy cat, all ears, listening. The inner ears glow green while
 * dictation is armed and turn gray when shortcuts are paused.
 */
const HEAD =
  "M32 22 C45.5 22 52.5 28.5 52.5 38.5 C52.5 47.5 44.5 53.5 32 53.5 C19.5 53.5 11.5 47.5 11.5 38.5 C11.5 28.5 18.5 22 32 22 Z";
const EARS = "M14.5 27 L16.5 11.5 L28 20.5 Z M49.5 27 L47.5 11.5 L36 20.5 Z";
const INNER_EARS = "M18 22.5 L19 15.5 L24.5 19.8 Z M46 22.5 L45 15.5 L39.5 19.8 Z";
const PINK = "#FF8FA3";

export function CatMark({
  size = 28,
  tone = "dark",
  paused = false,
  className,
}: {
  size?: number;
  /** "dark" = white cat on a black tile, "light" = black cat on a light tile, "auto" = follows the site theme. */
  tone?: "dark" | "light" | "auto";
  paused?: boolean;
  className?: string;
}) {
  const bg = tone === "auto" ? "var(--site-fg)" : tone === "dark" ? "#0B0B0C" : "#F5F5F4";
  const fg = tone === "auto" ? "var(--site-canvas)" : tone === "dark" ? "#FFFFFF" : "#0B0B0C";
  const ear = paused ? "#6B7280" : "#10B981";
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} role="img" aria-label="BetterWispr">
      <rect width="64" height="64" rx="15" fill={bg} />
      <g transform="translate(32 34) scale(0.94) translate(-32 -32)">
        <path d={EARS} fill={fg} stroke={fg} strokeWidth="5" strokeLinejoin="round" />
        <path d={HEAD} fill={fg} />
        <path d={INNER_EARS} fill={ear} stroke={ear} strokeWidth="2.2" strokeLinejoin="round" style={{ transition: "fill 300ms, stroke 300ms" }} />
        <ellipse cx="19.8" cy="43.2" rx="3.4" ry="2" fill={PINK} opacity="0.6" />
        <ellipse cx="44.2" cy="43.2" rx="3.4" ry="2" fill={PINK} opacity="0.6" />
        <path d="M20.5 37.5 q3.5 -4 7 0 M36.5 37.5 q3.5 -4 7 0" fill="none" stroke={bg} strokeWidth="2.6" strokeLinecap="round" />
        <path d="M30.6 40.6 h2.8 l-1.4 1.7z" fill={PINK} stroke={PINK} strokeWidth="1.4" strokeLinejoin="round" />
        <path
          d="M28.6 43.4 q1.7 2.1 3.4 0 q1.7 2.1 3.4 0"
          fill="none"
          stroke={bg}
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
