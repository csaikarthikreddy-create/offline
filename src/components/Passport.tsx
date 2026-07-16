import type { Stamp } from "@/lib/stamps";
import StampDie, { stampHash } from "./StampDie";

/** The passport — stamps the way a border officer leaves them: crooked,
 *  scattered, overlapping, different shapes and ink colors, uneven ink.
 *  Every position, tilt, shape, and fade is seeded from the stamp id, so
 *  your pages always look the same — it's YOUR passport, not a shuffle.
 *  Pages still snap horizontally: a thumb-flick per spread. */

const PER_PAGE = 8;

function StampMark({ s, n, slot }: { s: Stamp; n: number; slot: number }) {
  const h = stampHash(s.id);

  // loose 4×2 cells with jitter — scattered, but never piled in one corner
  const col = slot % 4;
  const row = Math.floor(slot / 4) % 2;
  const left = col * 24 + 3 + (h % 9); // %
  const top = row * 46 + 5 + ((h >> 3) % 14); // %
  const size = 54 + ((h >> 7) % 18); // 54–72px — actual-stamp small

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
      {n > 1 && (
        <span
          className="tnum absolute -right-1.5 -top-1 font-mono text-[9px] font-bold"
          style={{ color: s.rare ? "var(--color-pink)" : "var(--color-ink)" }}
        >
          ×{n}
        </span>
      )}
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

  // one season, one page. episode stamps are the diary — every night
  // prints its own die; rare circumstance stamps aggregate within their
  // season (×n) instead of wallpapering it. a heavy season overflows onto
  // a second spread, like a real passport does for a busy country.
  const seasons: { season: string; dies: Map<string, { s: Stamp; n: number }> }[] =
    [];
  for (const s of stamps) {
    const sn = s.season ?? seasons[seasons.length - 1]?.season ?? "";
    let g = seasons[seasons.length - 1];
    if (!g || g.season !== sn) {
      g = { season: sn, dies: new Map() };
      seasons.push(g);
    }
    const key = s.ep ? s.id : s.label;
    const d = g.dies.get(key);
    if (d) d.n += 1;
    else g.dies.set(key, { s, n: 1 });
  }

  const pages: {
    season: string;
    part: number;
    parts: number;
    items: { s: Stamp; n: number }[];
  }[] = [];
  for (const g of seasons) {
    const items = [...g.dies.values()];
    const parts = Math.ceil(items.length / PER_PAGE);
    for (let i = 0; i < items.length; i += PER_PAGE)
      pages.push({
        season: g.season,
        part: i / PER_PAGE + 1,
        parts,
        items: items.slice(i, i + PER_PAGE),
      });
  }
  const total = pages.reduce((n, p) => n + p.items.length, 0);

  return (
    <div>
      {/* the switcher moves between seasons now — the passport just stacks
          this season's page(s) vertically. no sideways scroll. */}
      <div className="flex flex-col border-2 border-ink">
        {pages.map((page, p) => (
          <div
            key={p}
            className="passport-page relative h-48 w-full overflow-hidden"
            style={{
              borderTop: p > 0 ? "2px dashed var(--color-hairline)" : undefined,
            }}
          >
            {page.items.map(({ s, n }, i) => (
              <StampMark key={s.id} s={s} n={n} slot={i} />
            ))}
            {page.parts > 1 && (
              <span className="absolute bottom-1.5 right-3 font-mono text-[9px] tracking-widest text-smoke">
                {page.part}/{page.parts}
              </span>
            )}
          </div>
        ))}
      </div>
      {total > PER_PAGE && (
        <p className="mt-1.5 text-center font-mono text-[10px] tracking-widest text-smoke">
          {total} stamps this season
        </p>
      )}
    </div>
  );
}
