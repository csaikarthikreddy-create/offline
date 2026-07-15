import type { Stamp } from "@/lib/stamps";

/** The passport — circumstance stamps in a booklet you flip, not a wall
 *  you scroll. Pages snap horizontally (a thumb-flick per spread); the
 *  stitched spine and page numbers do the "book" without a library. */

const PER_PAGE = 6;

function StampMark({ s, i }: { s: Stamp; i: number }) {
  const tilt = ((i * 37) % 13) - 6;
  const ink = s.rare ? "var(--color-flash)" : "var(--color-ink)";
  return (
    <div
      className="crayon flex aspect-square flex-col items-center justify-center rounded-full border-2 border-dashed p-1 text-center"
      style={{ borderColor: ink, color: ink, transform: `rotate(${tilt}deg)`, opacity: 0.85 }}
      title={`${s.label} · ${s.sub}`}
    >
      <span aria-hidden className="text-lg leading-none">
        {s.glyph}
      </span>
      <span
        className="mt-0.5 w-full truncate px-0.5 font-extrabold lowercase leading-tight"
        style={{ fontFamily: "var(--font-display)", fontSize: 10 }}
      >
        {s.label}
      </span>
      <span className="w-full truncate font-mono text-[9px] tracking-wide opacity-80">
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
        className="flex snap-x snap-mandatory gap-0 overflow-x-auto border-2 border-ink bg-paper"
        style={{ scrollbarWidth: "none" }}
      >
        {pages.map((page, p) => (
          <div
            key={p}
            className="relative w-full shrink-0 snap-center p-4 pb-6"
            style={{
              // the stitched spine between spreads
              borderLeft: p > 0 ? "2px dashed var(--color-hairline)" : undefined,
            }}
          >
            <div className="grid grid-cols-3 gap-3">
              {page.map((s, i) => (
                <StampMark key={s.id} s={s} i={p * PER_PAGE + i} />
              ))}
            </div>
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
