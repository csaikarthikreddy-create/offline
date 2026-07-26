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
  const [dir, setDir] = useState(1); // +1 turning to a newer page, -1 older
  const [editing, setEditing] = useState(false);
  const [picking, setPicking] = useState(false);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const season = order[idx] ?? seasonOf(new Date());
  const total = order.length;
  const current = seasonOf(new Date());

  // turn to a page, remembering which way we flipped (drives the animation)
  const go = (n: number) => {
    const clamped = Math.max(0, Math.min(total - 1, n));
    if (clamped === idx) return;
    setDir(clamped > idx ? 1 : -1);
    setIdx(clamped);
  };

  // one book page slides in from the side it's turning from
  const pageVariants = {
    enter: (d: number) => ({ x: d > 0 ? "45%" : "-45%", opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (d: number) => ({ x: d > 0 ? "-45%" : "45%", opacity: 0 }),
  };

  // a page-turn arrow — hidden entirely when there's only one season
  const arrow = (
    glyph: string,
    label: string,
    disabled: boolean,
    onClick: () => void,
  ) =>
    total > 1 ? (
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        aria-label={label}
        title={label}
        className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-ink bg-paper text-lg leading-none shadow-[2px_2px_0_var(--color-ink)] transition-all hover:bg-butter active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-20 disabled:shadow-none disabled:hover:bg-paper"
      >
        {glyph}
      </button>
    ) : null;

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
      {/* the switcher — a centered cluster: arrows hug the season name, so
          it reads as one control, not two buttons flung to the margins */}
      {editing ? (
        /* the naming booth — a small framed card, not a bare input */
        <form
          onSubmit={saveTitle}
          className="mx-auto flex w-full max-w-sm flex-col gap-2 border-2 border-ink bg-paper p-3 shadow-[4px_4px_0_var(--color-butter)]"
        >
          <label
            htmlFor="season-name"
            className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-smoke"
          >
            ✶ title this season
          </label>
          <input
            id="season-name"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={40}
            autoFocus
            placeholder={season}
            className="w-full border-2 border-ink bg-paper px-3 py-2 text-center text-lg font-extrabold lowercase tracking-tight outline-none focus:border-pink"
            style={{ fontFamily: "var(--font-display)" }}
          />
          <div className="flex gap-2">
            <button
              disabled={busy}
              className="flex-1 border-2 border-ink bg-butter px-3 py-2 font-mono text-xs font-semibold transition-colors hover:bg-ink hover:text-paper disabled:opacity-50"
            >
              {busy ? "…" : "✓ name it"}
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="border-2 border-ink/40 px-3 py-2 font-mono text-xs text-smoke transition-colors hover:border-ink hover:text-ink"
            >
              never mind
            </button>
          </div>
        </form>
      ) : (
        <div className="relative flex flex-col items-center gap-1">
          <div className="flex items-center gap-1.5">
            {arrow("‹", "older season", idx <= 0, () => go(idx - 1))}
            <AnimatePresence mode="wait">
              <motion.button
                key={title}
                type="button"
                onClick={() => total > 1 && setPicking((p) => !p)}
                title={total > 1 ? "jump to a season" : undefined}
                initial={reduced ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -6 }}
                transition={SPRING}
                className={`flex max-w-60 items-baseline gap-1 text-center font-extrabold lowercase leading-tight tracking-tight text-ink transition-colors hover:text-pink sm:max-w-md ${
                  title.length > 14 ? "text-lg sm:text-xl" : "text-2xl"
                }`}
                style={{ fontFamily: "var(--font-display)" }}
              >
                <span className="wrap-break-word">{title}</span>
                {total > 1 && (
                  <span className="shrink-0 align-middle font-mono text-xs text-smoke">▾</span>
                )}
              </motion.button>
            </AnimatePresence>
            {arrow("›", "newer season", idx >= total - 1, () => go(idx + 1))}
            <button
              type="button"
              onClick={() => {
                setDraft(rollNames[idx] ?? "");
                setEditing(true);
              }}
              aria-label="rename this season"
              title="rename this season"
              className="ml-0.5 flex h-8 w-8 shrink-0 items-center justify-center border-2 border-ink text-sm text-ink transition-colors hover:bg-ink hover:text-paper"
            >
              ✎
            </button>
          </div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-smoke">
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
                        go(i);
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

      {/* the doors — this season's numbers, links to the full lists */}
      <nav className="grid grid-cols-3 gap-2">
        <ProfileNavLink tile href="/me/roll" label="film roll" count={shotCount} />
        <ProfileNavLink tile href="/me/nights" label="hangs" count={hangCount} />
        <ProfileNavLink tile href="/me/people" label="the cast" count={castCount} />
      </nav>

      <section>
        <SectionLabel note={total > 1 ? "swipe to turn the page" : undefined}>
          the passport
        </SectionLabel>
        {reduced ? (
          <Passport stamps={seasonStamps} season={season} />
        ) : (
          <div className="relative overflow-hidden">
            <AnimatePresence mode="wait" custom={dir} initial={false}>
              <motion.div
                key={season}
                custom={dir}
                variants={pageVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={SPRING}
                drag={total > 1 ? "x" : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.18}
                onDragEnd={(_e, info) => {
                  if (info.offset.x < -60) go(idx + 1);
                  else if (info.offset.x > 60) go(idx - 1);
                }}
                className="touch-pan-y"
              >
                <Passport stamps={seasonStamps} season={season} />
              </motion.div>
            </AnimatePresence>
          </div>
        )}
      </section>

      <section>
        <SectionLabel note="tap a frame to relive it">the rolls</SectionLabel>
        <FilmRolls frames={frames} rollNames={rollNames} only={season} />
      </section>
    </div>
  );
}
