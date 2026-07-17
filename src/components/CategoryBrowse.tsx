"use client";

import { CATEGORIES } from "@/lib/categories";
import CategoryCard from "./CategoryCard";

/** Category illustration grid — the "pick your scene" browse doors. Lives on
 *  discover, not the landing: visitors choose a scene once they've stepped in. */
export default function CategoryBrowse() {
  return (
    <section aria-label="browse by category">
      <p className="mb-3 font-mono text-[10px] font-bold uppercase tracking-[0.3em] text-smoke">
        ✶ pick your scene
      </p>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-6">
        {CATEGORIES.map((c, i) => (
          <CategoryCard key={c.id} category={c} rotate={((i * 37) % 5) - 2} />
        ))}
      </div>
    </section>
  );
}
