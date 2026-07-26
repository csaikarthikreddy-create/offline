"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Category } from "@/lib/categories";
import { PALETTES } from "@/lib/design-spec";
import { VIBES, type VibeId } from "@/lib/vibes";
import Poster from "./Poster";

const EXTENSIONS = [".png", ".webp", ".jpg", ".jpeg"];

function imageCandidates(category: Category) {
  const base = category.image.replace(/\.(png|webp|jpe?g)$/i, "");
  return EXTENSIONS.map((ext) => `${base}${ext}`);
}

/** Category art with a brand-styled fallback. Probes png/webp/jpg via the
 *  categories API (volume + public/). Falls back to poster-ink blocks when
 *  no file is found. */
export function CategoryImage({
  category,
  className = "",
}: {
  category: Category;
  className?: string;
}) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const candidates = imageCandidates(category);

    const tryNext = (i: number) => {
      if (cancelled || i >= candidates.length) {
        setSrc(null);
        return;
      }
      const probe = new Image();
      probe.onload = () => {
        if (!cancelled) setSrc(candidates[i]);
      };
      probe.onerror = () => tryNext(i + 1);
      probe.src = candidates[i];
    };

    tryNext(0);
    return () => {
      cancelled = true;
    };
  }, [category]);

  const inks = Object.values(PALETTES);
  const ink = inks[category.id.length % inks.length];

  if (!src)
    return (
      <div
        aria-label={category.label}
        className={`flex items-center justify-center ${className}`}
        style={{
          background: `repeating-linear-gradient(135deg, ${ink.accent}22 0 18px, ${ink.accentB}22 18px 36px)`,
        }}
      >
        <span
          className="font-display text-5xl font-black"
          style={{ color: ink.accent }}
        >
          ✶
        </span>
      </div>
    );

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={category.label} className={`object-cover ${className}`} />
  );
}

/** the template that represents each category — the tile shows a REAL poster
 *  the host could make, not stock cartoon art. `vibe` maps to a VibeId, `demo`
 *  is the dummy headline printed on the sample, `tape` tints the washi strip.
 *  All new-library templates (no busy old collage sheets). */
const TILE: Record<
  string,
  { label: string; tape: string; vibe: VibeId; demo: string }
> = {
  parties: { label: "parties", tape: "#FFD23F", vibe: "mirrorball", demo: "house party" },
  birthdays: { label: "birthdays", tape: "#3BCEAC", vibe: "bowCake", demo: "bday bash" },
  workshops: { label: "workshops", tape: "#FF8FAB", vibe: "gallery", demo: "pottery night" },
  yoga: { label: "yoga", tape: "#0EA5E9", vibe: "coquetteBow", demo: "sunrise flow" },
  sports: { label: "sports", tape: "#FF6B35", vibe: "greenNights", demo: "doubles night" },
  more: { label: "more", tape: "#FFD23F", vibe: "queenOfHearts", demo: "game night" },
};

/** fixed sample date so the drawn poster is identical on server + client
 *  (no hydration drift from `new Date()`) */
const SAMPLE_DATE = new Date("2026-08-15T20:00:00");

/** One browse card — a taped-down scrapbook cutout: tilted, a strip of washi
 *  tape across the top, the scene photo, and a bold cut-out name chip. */
export default function CategoryCard({
  category,
  rotate = 0,
}: {
  category: Category;
  rotate?: number;
}) {
  const t =
    TILE[category.id] ??
    { label: category.label, tape: "#FFD23F", vibe: "mirrorball" as VibeId, demo: category.label };
  const v = VIBES[t.vibe];
  return (
    <Link
      href={`/c/${category.id}`}
      style={{ rotate: `${rotate}deg` }}
      className="group relative block border-2 border-ink bg-paper p-2 shadow-[5px_5px_0_var(--color-ink)] transition-transform hover:-rotate-1 hover:scale-[1.03]"
    >
      {/* washi tape holding the photo down */}
      <span
        aria-hidden
        className="absolute -top-2 left-1/2 z-10 h-5 w-16 -translate-x-1/2 -rotate-3 opacity-70"
        style={{ background: t.tape, boxShadow: "0 1px 0 rgba(0,0,0,.12)" }}
      />
      <span className="pointer-events-none relative block aspect-square overflow-hidden border-2 border-ink">
        <Poster
          title={t.demo}
          startsAt={SAMPLE_DATE}
          stylePack=""
          vibe=""
          spotsLeft={6}
          capacity={12}
          palette={{ accent: v.accent, accentB: v.accentB }}
          titleFont={v.titleFont}
          textEffect={v.textEffect}
          paperTint={v.paperTint}
          flair={v.flair}
          posterMode={v.posterMode}
        />
      </span>
      {/* the label — clean ink text, not a loud chip */}
      <span className="mt-1.5 flex items-center justify-between gap-1 px-0.5">
        <span className="truncate font-mono text-xs font-semibold lowercase tracking-wide text-ink">
          {t.label}
        </span>
        <span className="shrink-0 text-flash transition-transform group-hover:translate-x-1">
          →
        </span>
      </span>
    </Link>
  );
}
