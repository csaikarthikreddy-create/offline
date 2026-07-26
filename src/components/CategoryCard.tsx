"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Category } from "@/lib/categories";
import { PALETTES } from "@/lib/design-spec";
import CategoryArt from "./CategoryArt";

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

/** punchier tile names + a signature ink per scene — the scrapbook label,
 *  not the functional category name used by the agent / category page */
const TILE: Record<string, { name: string; ink: string; tape: string }> = {
  parties: { name: "the function", ink: "#FF2D92", tape: "#FFD23F" },
  birthdays: { name: "bday szn", ink: "#FF6B35", tape: "#3BCEAC" },
  workshops: { name: "make stuff", ink: "#7C3AED", tape: "#FF8FAB" },
  yoga: { name: "touch grass", ink: "#00A95C", tape: "#0EA5E9" },
  sports: { name: "game on", ink: "#0EA5E9", tape: "#FF6B35" },
  more: { name: "wildcard", ink: "#F43F5E", tape: "#FFD23F" },
};

/** One browse card — a taped-down scrapbook cutout: tilted, a strip of washi
 *  tape across the top, the scene photo, and a bold cut-out name chip. */
export default function CategoryCard({
  category,
  rotate = 0,
}: {
  category: Category;
  rotate?: number;
}) {
  const t = TILE[category.id] ?? { name: category.label, ink: "#FF2D92", tape: "#FFD23F" };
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
      <span className="relative block overflow-hidden border-2 border-ink">
        <CategoryArt id={category.id} className="aspect-4/3 w-full" />
      </span>
      {/* the cut-out name chip — bold, tilted, colored paper */}
      <span
        className="absolute -bottom-2 left-2 z-10 inline-block -rotate-1 border-2 border-ink px-2 py-0.5 font-display text-sm font-black lowercase leading-none text-paper shadow-[2px_2px_0_var(--color-ink)]"
        style={{ background: t.ink }}
      >
        {t.name}
      </span>
      <span className="absolute -bottom-2 right-1 z-10 text-flash transition-transform group-hover:translate-x-1">
        →
      </span>
    </Link>
  );
}
