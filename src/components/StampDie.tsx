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
  // long names get a wide rectangular die — circles and long titles don't
  // mix, which is why real stamp shops cut oblongs for wordy stamps
  const wordy = label.length > 11;
  const shape = wordy
    ? SHAPES[2 + ((h >> 9) % 2)] // rounded-sm | rounded-md
    : SHAPES[(h >> 9) % SHAPES.length];
  const width = wordy ? size * 1.35 : size;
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
        width,
        height: size * (shape === "rounded-[50%/38%]" ? 0.72 : wordy ? 0.8 : 0.94),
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
      {/* the LABEL is the collectible — it gets the big type, on ONE line,
          sized to the die. no wordmark: every die saying "offline" made the
          brand the loudest ink and cut the actual stamp name off the die */}
      {glyph && (
        <span
          className="leading-none"
          style={{ fontSize: Math.max(12, size * 0.24) }}
        >
          {glyph}
        </span>
      )}
      <span
        className="mt-0.5 w-full truncate px-0.5 text-center font-extrabold lowercase leading-none"
        style={{
          fontFamily: "var(--font-display)",
          // one line, always: scale the type to the label until it fits,
          // floor at 7px, then let truncate take the tail. ~0.56em/char
          // for the display face; the die keeps ~10px of border padding.
          fontSize: Math.max(
            7,
            Math.min(11, (width - 10) / (label.length * 0.56)),
          ),
        }}
      >
        {label}
      </span>
      {sub && (
        <span className="mt-0.5 w-full truncate text-center font-mono text-[8px] leading-none tracking-wide">
          {sub}
        </span>
      )}
    </div>
  );
}
