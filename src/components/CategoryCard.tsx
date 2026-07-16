"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Category } from "@/lib/categories";
import { PALETTES } from "@/lib/design-spec";

/** Category art with a brand-styled fallback: until the host drops the real
 *  illustration into public/categories/, the card renders poster-ink blocks
 *  instead of a broken image — pages work before the assets land.
 *  Probed on mount (not <img onError>) so a 404 that lands before React
 *  hydrates still swaps to the fallback instead of a broken-image glyph. */
export function CategoryImage({
  category,
  className = "",
}: {
  category: Category;
  className?: string;
}) {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const probe = new Image();
    probe.onload = () => setOk(true);
    probe.src = category.image;
  }, [category.image]);

  const inks = Object.values(PALETTES);
  const ink = inks[category.id.length % inks.length];

  if (!ok)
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
    <img
      src={category.image}
      alt={category.label}
      className={`object-cover ${className}`}
    />
  );
}

/** One browse card — the landing grid and anywhere else categories surface. */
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
