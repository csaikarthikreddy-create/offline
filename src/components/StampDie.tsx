/** One stamp die — the same rubber stamp everywhere it lands (passport,
 *  ticket). Shape, tilt, ink color, pressure, and half-inked edges are all
 *  seeded from the stamp id, so a given stamp always prints the same way.
 *  The ink pad is a border officer's: black, blue, green, red — rare
 *  circumstances print in pink. */

export const stampHash = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
};

/** shape of the die — circle, oval, rectangle, double-ring rectangle */
const SHAPES = [
  "rounded-full",
  "rounded-[50%/38%]",
  "rounded-sm",
  "rounded-md",
] as const;

const INKS = [
  "var(--color-ink)",
  "var(--color-flash)",
  "var(--color-leaf)",
  "var(--color-alarm)",
];

export const stampInk = (id: string, rare: boolean) =>
  rare ? "var(--color-pink)" : INKS[stampHash(id) % INKS.length];

export default function StampDie({
  id,
  glyph,
  label,
  sub,
  rare = false,
  size = 56,
  rotate,
  faded = false,
}: {
  /** stable seed — every visual trait derives from it */
  id: string;
  glyph?: string;
  label: string;
  sub?: string;
  rare?: boolean;
  size?: number;
  /** override the seeded tilt (the ticket lays its stamps deliberately) */
  rotate?: number;
  faded?: boolean;
}) {
  const h = stampHash(id);
  const ink = stampInk(id, rare);
  const shape = SHAPES[(h >> 9) % SHAPES.length];
  const doubleRing = (h >> 11) % 3 === 0;
  const pressure = faded ? 0.38 : 0.55 + ((h >> 13) % 30) / 100; // ink left on the die
  // some stamps didn't get full pressure — one edge trails off
  const halfInked = (h >> 15) % 4 === 0;
  const maskAngle = 60 + ((h >> 17) % 240);
  const rot = rotate ?? ((h >> 5) % 37) - 18; // −18°..18°
  const mask = halfInked
    ? `linear-gradient(${maskAngle}deg, #000 55%, rgba(0,0,0,0.25))`
    : undefined;

  return (
    <div
      role="img"
      aria-label={sub ? `${label} — ${sub}` : label}
      title={sub ? `${label} · ${sub}` : label}
      className={`crayon stamp-ink-real flex flex-col items-center justify-center border-2 p-1 text-center ${shape}`}
      style={{
        width: size,
        height: size * (shape === "rounded-[50%/38%]" ? 0.72 : 0.94),
        borderColor: ink,
        color: ink,
        opacity: pressure,
        transform: `rotate(${rot}deg)`,
        boxShadow: doubleRing
          ? `inset 0 0 0 3px transparent, inset 0 0 0 4px ${ink}`
          : undefined,
        WebkitMaskImage: mask,
        maskImage: mask,
      }}
    >
      {/* at real-stamp size the wordmark only fits on the bigger dies —
          on small ones the ink is the point, not the fine print */}
      {size > 58 && (
        <span className="font-mono text-[9px] font-bold leading-none tracking-widest">
          ✶ offline
        </span>
      )}
      {glyph && (
        <span
          className="leading-none"
          style={{ fontSize: Math.max(11, size * 0.2) }}
        >
          {glyph}
        </span>
      )}
      <span
        className="mt-0.5 w-full truncate px-0.5 font-extrabold lowercase leading-none"
        style={{ fontFamily: "var(--font-display)", fontSize: 9.5 }}
      >
        {label}
      </span>
      {sub && (
        <span className="mt-0.5 w-full truncate font-mono text-[9px] leading-none tracking-wide">
          {sub}
        </span>
      )}
    </div>
  );
}
