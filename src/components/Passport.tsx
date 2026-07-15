import type { Stamp } from "@/lib/stamps";

/** The passport — stamps the way a border officer leaves them: crooked,
 *  scattered, overlapping, different shapes, uneven ink. Every position,
 *  tilt, shape, and fade is seeded from the stamp id, so your pages always
 *  look the same — it's YOUR passport, not a shuffle. Pages still snap
 *  horizontally: a thumb-flick per spread. */

const PER_PAGE = 8;

const hash = (s: string) => {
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

function StampMark({ s, slot }: { s: Stamp; slot: number }) {
  const h = hash(s.id);
  const ink = s.rare ? "var(--color-flash)" : "var(--color-ink)";

  // loose 4×2 cells with jitter — scattered, but never piled in one corner
  const col = slot % 4;
  const row = Math.floor(slot / 4) % 2;
  const left = col * 24 + 3 + (h % 9); // %
  const top = row * 46 + 5 + ((h >> 3) % 14); // %
  const rot = ((h >> 5) % 37) - 18; // −18°..18°
  const size = 48 + ((h >> 7) % 20); // 48–68px — actual-stamp small
  const shape = SHAPES[(h >> 9) % SHAPES.length];
  const doubleRing = (h >> 11) % 3 === 0;
  const pressure = 0.55 + ((h >> 13) % 30) / 100; // 0.55–0.85 ink
  // some stamps didn't get full pressure — one edge trails off
  const halfInked = (h >> 15) % 4 === 0;
  const maskAngle = 60 + ((h >> 17) % 240);

  return (
    <div
      role="img"
      aria-label={`${s.label} — ${s.sub}`}
      title={`${s.label} · ${s.sub}`}
      className={`crayon stamp-ink-real absolute flex flex-col items-center justify-center border-2 p-1 text-center ${shape}`}
      style={{
        left: `${left}%`,
        top: `${top}%`,
        width: size,
        height: size * (shape === "rounded-[50%/38%]" ? 0.72 : 0.94),
        borderColor: ink,
        color: ink,
        opacity: pressure,
        transform: `rotate(${rot}deg)`,
        boxShadow: doubleRing ? `inset 0 0 0 3px transparent, inset 0 0 0 4px ${ink}` : undefined,
        WebkitMaskImage: halfInked
          ? `linear-gradient(${maskAngle}deg, #000 55%, rgba(0,0,0,0.25))`
          : undefined,
        maskImage: halfInked
          ? `linear-gradient(${maskAngle}deg, #000 55%, rgba(0,0,0,0.25))`
          : undefined,
      }}
    >
      {/* at real-stamp size the wordmark only fits on the bigger dies —
          on small ones the ink is the point, not the fine print */}
      {size > 58 && (
        <span className="font-mono text-[9px] font-bold leading-none tracking-widest">
          ✶ offline
        </span>
      )}
      <span
        className="mt-0.5 w-full truncate px-0.5 font-extrabold lowercase leading-none"
        style={{ fontFamily: "var(--font-display)", fontSize: 9.5 }}
      >
        {s.glyph} {s.label}
      </span>
      <span className="mt-0.5 w-full truncate font-mono text-[9px] leading-none tracking-wide">
        {s.sub}
      </span>
    </div>
  );
}

export default function Passport({ stamps }: { stamps: Stamp[] }) {
  if (stamps.length === 0)
    return (
      <p className="font-quote italic text-smoke">
        blank passport ✶ walk into a hang and the stamps start landing.
      </p>
    );

  const pages: Stamp[][] = [];
  for (let i = 0; i < stamps.length; i += PER_PAGE)
    pages.push(stamps.slice(i, i + PER_PAGE));

  return (
    <div>
      <div
        className="flex snap-x snap-mandatory overflow-x-auto border-2 border-ink"
        style={{ scrollbarWidth: "none" }}
      >
        {pages.map((page, p) => (
          <div
            key={p}
            className="passport-page relative h-48 w-full shrink-0 snap-center overflow-hidden"
            style={{
              borderLeft: p > 0 ? "2px dashed var(--color-hairline)" : undefined,
            }}
          >
            {page.map((s, i) => (
              <StampMark key={s.id} s={s} slot={i} />
            ))}
            <span className="absolute bottom-1.5 right-3 font-mono text-[9px] tracking-widest text-smoke">
              pg {p + 1}/{pages.length}
            </span>
          </div>
        ))}
      </div>
      {pages.length > 1 && (
        <p className="mt-1.5 text-center font-mono text-[10px] tracking-widest text-smoke">
          ← flick to flip · {stamps.length} stamps →
        </p>
      )}
    </div>
  );
}
