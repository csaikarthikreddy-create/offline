import type { Stamp } from "@/lib/stamps";
import StampDie, { stampHash } from "./StampDie";

/** The passport — stamps the way a border officer leaves them: crooked,
 *  scattered, overlapping, different shapes and ink colors, uneven ink.
 *  Every position, tilt, shape, and fade is seeded from the stamp id, so
 *  your pages always look the same — it's YOUR passport, not a shuffle.
 *  Pages still snap horizontally: a thumb-flick per spread. */

const PER_PAGE = 8;

function StampMark({ s, slot }: { s: Stamp; slot: number }) {
  const h = stampHash(s.id);

  // loose 4×2 cells with jitter — scattered, but never piled in one corner
  const col = slot % 4;
  const row = Math.floor(slot / 4) % 2;
  const left = col * 24 + 3 + (h % 9); // %
  const top = row * 46 + 5 + ((h >> 3) % 14); // %
  const size = 48 + ((h >> 7) % 20); // 48–68px — actual-stamp small

  return (
    <div className="absolute" style={{ left: `${left}%`, top: `${top}%` }}>
      <StampDie
        id={s.id}
        glyph={s.glyph}
        label={s.label}
        sub={s.sub}
        rare={s.rare}
        size={size}
      />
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
