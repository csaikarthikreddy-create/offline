"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PALETTES, type PaletteId } from "@/lib/design-spec";
import { setPaletteAction } from "@/app/actions";

/** Host-only: the 10 template variants, live. Each swatch pair is a palette
 *  from the design system; tapping restyles the poster instantly — no image
 *  generation, no storage, just tokens swapping on the same template. */
export default function PalettePicker({
  slug,
  current,
}: {
  slug: string;
  current: PaletteId | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pick = async (id: PaletteId) => {
    setBusy(id);
    setError(null);
    const res = await setPaletteAction(slug, id);
    setBusy(null);
    if (!res.ok) return setError(res.error);
    router.refresh();
  };

  return (
    <section>
      <p className="mb-2 font-mono text-[10px] tracking-[0.3em] text-smoke">
        <span className="text-ink">✶</span> restyle the invite — host only
      </p>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(PALETTES) as PaletteId[]).map((id) => {
          const p = PALETTES[id];
          const active = id === current;
          return (
            <button
              key={id}
              onClick={() => pick(id)}
              disabled={busy !== null}
              title={p.label}
              aria-label={`palette: ${p.label}`}
              className={`flex items-center gap-1.5 border-2 px-2 py-1.5 font-mono text-[10px] transition-transform active:scale-95 ${
                active ? "border-ink" : "border-hairline hover:border-ink"
              } ${busy === id ? "animate-pulse" : ""}`}
            >
              <span
                className="inline-block h-3.5 w-3.5"
                style={{ background: p.accent }}
              />
              <span
                className="inline-block h-3.5 w-3.5"
                style={{ background: p.accentB }}
              />
              {active && <span>✓</span>}
            </button>
          );
        })}
      </div>
      {error && <p className="mt-2 text-sm text-vermilion">{error}</p>}
    </section>
  );
}
