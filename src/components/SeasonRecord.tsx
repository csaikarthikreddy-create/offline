"use client";

import { useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import type { Stamp } from "@/lib/stamps";
import { seasonOf } from "@/lib/stamps";
import { renameRollAction } from "@/app/actions";
import { SPRING } from "@/lib/motion";
import Passport from "./Passport";
import FilmRolls, { type Frame } from "./FilmRolls";
import SectionLabel from "./SectionLabel";
import ProfileNavLink from "./ProfileNavLink";

/** The record, scoped to ONE season at a time — the profile is a snapshot
 *  of where you are now, not a scroll through your whole life. A switcher
 *  steps between seasons (newest = current, the default); the passport page
 *  and the film rolls both re-scope to the chosen season together. */
export default function SeasonRecord({
  stamps,
  frames,
  rollNames,
  castBySeason,
  upcomingBySeason,
}: {
  stamps: Stamp[];
  frames: Frame[];
  rollNames: Record<number, string | null>;
  /** people you met, counted per season you met them */
  castBySeason: Record<string, number>;
  /** plans still on the calendar, per season — pads the current season's
   *  hangs so it never reads empty while it's still filling */
  upcomingBySeason: Record<string, number>;
}) {
  const reduced = useReducedMotion();

  // the seasons present, oldest→newest, from both stamps and frames
  const order: string[] = [];
  const seen = new Set<string>();
  const push = (s: string) => {
    if (s && !seen.has(s)) {
      seen.add(s);
      order.push(s);
    }
  };
  for (const f of frames) push(seasonOf(new Date(f.startsAt)));
  for (const s of stamps) if (s.season) push(s.season);

  // default to the newest season — the one you're living in
  const [idx, setIdx] = useState(Math.max(0, order.length - 1));
  const [editing, setEditing] = useState(false);
  const [picking, setPicking] = useState(false);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const season = order[idx] ?? seasonOf(new Date());
  const total = order.length;
  const current = seasonOf(new Date());

  const seasonStamps = stamps.filter((s) => s.season === season);
  const epCount = seasonStamps.filter((s) => s.ep).length;
  const title = rollNames[idx] || season;

  // the tiles scope to THIS season — its film, its hangs, its cast
  const seasonFrames = frames.filter(
    (f) => seasonOf(new Date(f.startsAt)) === season,
  );
  const shotCount = seasonFrames.filter((f) => f.shotSrc).length;
  const upcoming = upcomingBySeason[season] ?? 0;
  // hangs = nights walked into + plans still on the calendar this season
  const hangCount = seasonFrames.length + upcoming;
  const castCount = castBySeason[season] ?? 0;

  const saveTitle = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    await renameRollAction(idx, draft);
    setBusy(false);
    setEditing(false);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* the switcher — prev/next around the season name, position + count */}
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
        <div className="min-w-0 flex-1 text-center">
          {editing ? (
            <form onSubmit={saveTitle} className="flex items-center gap-2">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={40}
                autoFocus
                placeholder={season}
                aria-label={`name for ${season}`}
                className="min-w-0 flex-1 border-2 border-ink bg-paper px-2 py-1 text-center font-mono text-sm outline-none focus:border-pink"
              />
              <button
                disabled={busy}
                className="shrink-0 border-2 border-ink bg-ink px-2.5 py-1 font-mono text-xs text-paper disabled:opacity-50"
              >
                {busy ? "…" : "name it"}
              </button>
            </form>
          ) : (
            <div className="relative">
              <AnimatePresence mode="wait">
                <motion.div
                  key={title}
                  initial={reduced ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, y: -6 }}
                  transition={SPRING}
                  className="flex items-center justify-center gap-1.5"
                >
                  {/* tap the name to JUMP to any season (scales past the
                      arrows); the ✎ renames just this one */}
                  <button
                    type="button"
                    onClick={() => setPicking((p) => !p)}
                    title="jump to a season"
                    className="min-w-0 truncate text-2xl font-extrabold lowercase leading-none tracking-tight text-ink transition-colors hover:text-pink"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    {title}
                    {total > 1 && (
                      <span className="ml-1 align-middle font-mono text-xs text-smoke">
                        ▾
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDraft(rollNames[idx] ?? "");
                      setEditing(true);
                    }}
                    aria-label="rename this season"
                    title="rename this season"
                    className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-ink text-sm text-ink transition-colors hover:bg-ink hover:text-paper"
                  >
                    ✎
                  </button>
                </motion.div>
              </AnimatePresence>
              <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-smoke">
                s{idx + 1}/{total} · {epCount} {epCount === 1 ? "ep" : "eps"}
                {season === current && (
                  <span className="ml-1.5 text-flash">● now filming</span>
                )}
              </p>

              {/* the jump menu — a scrollable list, so 2 or 20 seasons all
                  reach in one tap */}
              {picking && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setPicking(false)}
                    aria-hidden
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
                          <span className="truncate">{rollNames[i] || s}</span>
                          <span className="shrink-0 text-[10px] tracking-widest opacity-60">
                            s{i + 1}
                          </span>
                        </button>
                      ))}
                  </div>
                </>
              )}
            </div>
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

      {/* the doors — this season's numbers, links to the full lists */}
      <nav className="grid grid-cols-3 gap-2">
        <ProfileNavLink tile href="/me/roll" label="film roll" count={shotCount} />
        <ProfileNavLink tile href="/me/nights" label="hangs" count={hangCount} />
        <ProfileNavLink tile href="/me/people" label="the cast" count={castCount} />
      </nav>

      <section>
        <SectionLabel>the passport</SectionLabel>
        <Passport stamps={seasonStamps} />
      </section>

      <section>
        <SectionLabel note="tap a frame to relive it">the rolls</SectionLabel>
        <FilmRolls frames={frames} rollNames={rollNames} only={season} />
      </section>
    </div>
  );
}
