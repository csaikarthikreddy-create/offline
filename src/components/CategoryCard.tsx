"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Category } from "@/lib/categories";
import { PALETTES } from "@/lib/design-spec";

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

/** One browse card — the discover grid and anywhere else categories surface. */
export default function CategoryCard({
  category,
  rotate = 0,
}: {
  category: Category;
  rotate?: number;
}) {
  return (
    <Link
      href={`/c/${category.id}`}
      style={{ rotate: `${rotate}deg` }}
      className="group block border-2 border-ink bg-paper shadow-[5px_5px_0_var(--color-butter)] transition-transform hover:-rotate-1 hover:scale-[1.02]"
    >
      <CategoryImage category={category} className="aspect-[4/3] w-full" />
      <span className="flex items-center justify-between border-t-2 border-ink px-3 py-2">
        <span className="font-mono text-[11px] font-bold lowercase tracking-widest">
          {category.label}
        </span>
        <span className="text-flash transition-transform group-hover:translate-x-1">
          →
        </span>
      </span>
    </Link>
  );
}
