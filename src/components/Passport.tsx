import type { Stamp } from "@/lib/stamps";
import StampDie, { stampHash } from "./StampDie";

/** The passport — ONE book page per season (the season switcher turns the
 *  pages). Stamps land the way a border officer leaves them: crooked,
 *  scattered, different shapes and inks. Every position, tilt, and fade is
 *  seeded from the stamp id, so YOUR page always looks the same.
 *
 *  Fill, don't paginate: a season's stamps spread to fill the whole page,
 *  spacing out when there are few (whitespace is fine) and tightening —
 *  overlapping, like a busy country's page — only once the page fills up. */

function layoutFor(count: number) {
  // columns chosen to fill a landscape page; more stamps → more columns,
  // smaller dies, and the seeded jitter starts to overlap them
  const aspect = 1.5; // page is wider than tall
  const cols = Math.min(6, Math.max(2, Math.round(Math.sqrt(count * aspect))));
  const rows = Math.max(1, Math.ceil(count / cols));
  // size shrinks as the page gets busy, but never below a legible floor
  const size = Math.max(46, Math.min(96, Math.round(150 / Math.sqrt(count + 0.5)) + 26));
  return { cols, rows, size };
}

function StampMark({
  s,
  n,
  slot,
  cols,
  rows,
  size,
}: {
  s: Stamp;
  n: number;
  slot: number;
  cols: number;
  rows: number;
  size: number;
}) {
  const h = stampHash(s.id);
  const col = slot % cols;
  const row = Math.floor(slot / cols);
  // cell center, in %, with a seeded wobble so the grid never shows
  const cellW = 100 / cols;
  const cellH = 100 / rows;
  const jitterX = ((h % 100) / 100 - 0.5) * cellW * 0.5;
  const jitterY = (((h >> 5) % 100) / 100 - 0.5) * cellH * 0.5;
  const left = cellW * (col + 0.5) + jitterX;
  const top = cellH * (row + 0.5) + jitterY;

  return (
    <div
      className="absolute -translate-x-1/2 -translate-y-1/2"
      style={{ left: `${left}%`, top: `${top}%` }}
    >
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

export default function Passport({
  stamps,
  season,
}: {
  stamps: Stamp[];
  /** the season this page belongs to — printed small, like a country header */
  season?: string;
}) {
  // episode stamps are the diary — every night prints its own die; rare
  // circumstance stamps aggregate (×n) instead of wallpapering the page
  const dies = new Map<string, { s: Stamp; n: number }>();
  for (const s of stamps) {
    const key = s.ep ? s.id : s.label;
    const d = dies.get(key);
    if (d) d.n += 1;
    else dies.set(key, { s, n: 1 });
  }
  const items = [...dies.values()];
  const { cols, rows, size } = layoutFor(Math.max(1, items.length));

  return (
    <div>
      {/* the book: a dark spine down the left, a paper page to its right */}
      <div className="passport-book relative flex overflow-hidden border-2 border-ink bg-paper shadow-[5px_5px_0_var(--color-ink)]">
        {/* spine */}
        <div className="relative w-4 shrink-0 border-r-2 border-ink bg-ink sm:w-5">
          <span className="absolute inset-y-2 left-1/2 w-px translate-x-[-3px] border-l border-dashed border-paper/40" />
          <span className="absolute inset-y-2 left-1/2 w-px translate-x-[2px] border-l border-dashed border-paper/40" />
        </div>

        {/* the page */}
        <div className="relative min-h-52 flex-1 sm:min-h-60">
          {/* faint margin rule near the spine, like a real passport page */}
          <span className="pointer-events-none absolute inset-y-3 left-3 w-px bg-ink/10" />

          {items.length === 0 ? (
            <p className="flex h-full min-h-52 items-center justify-center px-6 text-center font-quote italic text-smoke">
              blank page ✶ walk into a hang and the stamps start landing.
            </p>
          ) : (
            <div className="absolute inset-4">
              {items.map(({ s, n }, i) => (
                <StampMark
                  key={s.id}
                  s={s}
                  n={n}
                  slot={i}
                  cols={cols}
                  rows={rows}
                  size={size}
                />
              ))}
            </div>
          )}

          {/* page footer — season + stamp count, like a page number */}
          <div className="pointer-events-none absolute bottom-1.5 right-3 flex items-center gap-2 font-mono text-[9px] tracking-widest text-smoke">
            {season && <span className="uppercase">{season}</span>}
            {items.length > 0 && (
              <span className="tnum">
                {stamps.length} {stamps.length === 1 ? "stamp" : "stamps"}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
