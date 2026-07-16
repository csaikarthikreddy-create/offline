"use client";

import { useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import type { Stamp } from "@/lib/stamps";
import { seasonOf } from "@/lib/stamps";
import { SPRING } from "@/lib/motion";
import Passport from "./Passport";
import SectionLabel from "./SectionLabel";

export interface PublicNight {
  slug: string;
  title: string;
  startsAt: Date | string;
  guestNumber: number | null;
  status: string;
  checkedIn: boolean;
  hosting: boolean;
  shared: boolean;
}

/** Someone else's record, scoped one season at a time — a read-only season
 *  switcher over their passport. The stamps already tell the story of their
 *  nights, so there's no hangs list here; the whole hang log stays private. */
export default function PublicRecord({
  stamps,
  nights,
}: {
  stamps: Stamp[];
  nights: PublicNight[];
}) {
  const reduced = useReducedMotion();

  // seasons present, oldest→newest, from stamps + nights
  const order: string[] = [];
  const seen = new Set<string>();
  const push = (s: string) => {
    if (s && !seen.has(s)) {
      seen.add(s);
      order.push(s);
    }
  };
  for (const n of nights) push(seasonOf(new Date(n.startsAt)));
  for (const s of stamps) if (s.season) push(s.season);

  const [idx, setIdx] = useState(Math.max(0, order.length - 1));
  const [picking, setPicking] = useState(false);
  const season = order[idx] ?? seasonOf(new Date());
  const total = order.length;

  const seasonStamps = stamps.filter((s) => s.season === season);
  const seasonNights = nights.filter(
    (n) => seasonOf(new Date(n.startsAt)) === season,
  );

  if (total === 0)
    return <p className="font-quote italic text-smoke">no record yet.</p>;

  return (
    <div className="flex flex-col gap-5">
      {/* the switcher — arrows + a jump menu, read-only */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={idx === 0}
          onClick={() => setIdx((i) => Math.max(0, i - 1))}
          aria-label="older season"
          className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-ink font-mono text-sm transition-colors hover:bg-ink hover:text-paper disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-ink"
        >
          ←
        </button>
        <div className="relative min-w-0 flex-1 text-center">
          <AnimatePresence mode="wait">
            <motion.button
              type="button"
              key={season}
              onClick={() => total > 1 && setPicking((p) => !p)}
              initial={reduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -6 }}
              transition={SPRING}
              className="mx-auto block max-w-full truncate text-2xl font-extrabold lowercase leading-none tracking-tight text-ink transition-colors hover:text-pink"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {season}
              {total > 1 && (
                <span className="ml-1 align-middle font-mono text-xs text-smoke">
                  ▾
                </span>
              )}
            </motion.button>
          </AnimatePresence>
          <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-smoke">
            s{idx + 1}/{total} · {seasonNights.length}{" "}
            {seasonNights.length === 1 ? "ep" : "eps"}
          </p>
          {picking && (
            <>
              <div
                className="fixed inset-0 z-20"
                aria-hidden
                onClick={() => setPicking(false)}
              />
              <div className="absolute left-1/2 top-full z-30 mt-2 max-h-64 w-56 max-w-[80vw] -translate-x-1/2 overflow-y-auto border-2 border-ink bg-paper shadow-[4px_4px_0_var(--color-ink)]">
                {order
                  .map((s, i) => ({ s, i }))
                  .reverse()
                  .map(({ s, i }) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setIdx(i);
                        setPicking(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left font-mono text-xs transition-colors hover:bg-ink hover:text-paper ${
                        i === idx ? "bg-butter" : ""
                      }`}
                    >
                      <span className="truncate">{s}</span>
                      <span className="shrink-0 text-[10px] tracking-widest opacity-60">
                        s{i + 1}
                      </span>
                    </button>
                  ))}
              </div>
            </>
          )}
        </div>
        <button
          type="button"
          disabled={idx >= total - 1}
          onClick={() => setIdx((i) => Math.min(total - 1, i + 1))}
          aria-label="newer season"
          className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-ink font-mono text-sm transition-colors hover:bg-ink hover:text-paper disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-ink"
        >
          →
        </button>
      </div>

      {seasonStamps.length > 0 && (
        <section>
          <SectionLabel>the passport</SectionLabel>
          <Passport stamps={seasonStamps} />
        </section>
      )}
    </div>
  );
}
