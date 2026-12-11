/**
 * BetterWispr mark: a cat with its eyes closed, listening. The inner ears glow green while
 * dictation is armed and turn gray when shortcuts are paused.
 */
const HEAD =
  "M14 46 C14 36 15 30 17 25 L15 12 C15 10.5 16.5 10 17.5 10.8 L26 18.5 C29.5 17.6 34.5 17.6 38 18.5 L46.5 10.8 C47.5 10 49 10.5 49 12 L47 25 C49 30 50 36 50 46 C50 51 45 54 32 54 C19 54 14 51 14 46 Z";
const EARS =
  "M18.2 15.6 L24.3 21.2 C22.6 22 21 23 19.7 24.2 Z M45.8 15.6 L39.7 21.2 C41.4 22 43 23 44.3 24.2 Z";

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
  // "auto" inverts against the page: a light tile on the dark site, a dark tile on the light site.
  const bg = tone === "auto" ? "var(--site-fg)" : tone === "dark" ? "#0B0B0C" : "#F5F5F4";
  const fg = tone === "auto" ? "var(--site-canvas)" : tone === "dark" ? "#FFFFFF" : "#0B0B0C";
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label="BetterWispr"
    >
      <rect width="64" height="64" rx="15" fill={bg} />
      <g transform="translate(32 33) scale(0.9) translate(-32 -32)">
        <path d={HEAD} fill={fg} />
        <path d={EARS} fill={paused ? "#6B7280" : "#10B981"} style={{ transition: "fill 300ms" }} />
        <path
          d="M21.5 36.5 q3.5 3.2 7 0 M35.5 36.5 q3.5 3.2 7 0"
          fill="none"
          stroke={bg}
          strokeWidth="2.7"
          strokeLinecap="round"
        />
        <path d="M30.1 42.3 h3.8 l-1.9 2.3z" fill={bg} stroke={bg} strokeWidth="1.1" strokeLinejoin="round" />
      </g>
    </svg>
  );
}
