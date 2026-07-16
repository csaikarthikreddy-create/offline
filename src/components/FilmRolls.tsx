"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { renameRollAction } from "@/app/actions";
import { ROLL_FRAMES, seasonOf } from "@/lib/stamps";
import { fmtShort } from "@/lib/dates";
import { SPRING } from "@/lib/motion";

/** Seasons of your life — a season is the calendar's (max four a year,
 *  that's what makes one worth titling), an episode is a hang, and a roll
 *  is just film: 12 frames, and when it's full you load another. A heavy
 *  summer simply burns more rolls. Retitle a season like a chapter. */

export interface Frame {
  eventId: string;
  slug: string;
  title: string;
  startsAt: string; // ISO
  shotSrc?: string | null;
}

const sprockets =
  "repeating-linear-gradient(90deg, transparent 0 8px, var(--color-paper) 8px 14px, transparent 14px 22px)";

function Strip({ frames, latest }: { frames: (Frame | null)[]; latest?: boolean }) {
  const reduced = useReducedMotion();
  return (
    <div
      className="overflow-x-auto border-2 border-ink bg-night px-1.5 py-1"
      style={{ scrollbarWidth: "none" }}
    >
      <div className="min-w-max">
      <div aria-hidden className="h-2 opacity-60" style={{ background: sprockets }} />
      <div className="flex gap-1 py-1">
        {frames.map((f, i) =>
          f ? (
            <motion.div
              key={f.eventId}
              initial={
                latest && i === frames.filter(Boolean).length - 1 && !reduced
                  ? { x: 18, opacity: 0 }
                  : false
              }
              animate={{ x: 0, opacity: 1 }}
              transition={SPRING}
              className="w-14 shrink-0 sm:w-16"
            >
              <Link
                href={`/e/${f.slug}/reveal`}
                title={f.title}
                className="block aspect-square overflow-hidden border border-paper/40 bg-[#0d0f13] transition-transform hover:scale-105 hover:border-paper active:scale-95"
              >
                {f.shotSrc ? (
                  /* top-anchored crop — the selfie inset prints at the top
                     of the composite, so a center crop beheads it */
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={f.shotSrc}
                    alt={f.title}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center font-mono text-[9px] text-paper/70">
                    {fmtShort(new Date(f.startsAt)).replace(" ", "")}
                  </span>
                )}
              </Link>
            </motion.div>
          ) : (
            <div
              key={`empty-${i}`}
              className="aspect-square w-14 shrink-0 border border-paper/10 bg-[#0d0f13] sm:w-16"
            />
          ),
        )}
      </div>
      <div aria-hidden className="h-2 opacity-60" style={{ background: sprockets }} />
      </div>
    </div>
  );
}

function SeasonTitle({
  index,
  fallback,
  name,
  eps,
  filming,
}: {
  index: number;
  fallback: string;
  name: string | null;
  eps: number;
  filming: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name ?? "");
  const [busy, setBusy] = useState(false);
  const title = name || fallback;

  if (editing)
    return (
      <form
        className="flex items-center gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          await renameRollAction(index, draft);
          setBusy(false);
          setEditing(false);
        }}
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={40}
          autoFocus
          placeholder={fallback}
          aria-label={`title for season ${index + 1}`}
          className="min-w-0 flex-1 border-2 border-ink bg-paper px-2 py-1 font-mono text-xs outline-none focus:border-flash"
        />
        <button
          disabled={busy}
          className="border-2 border-ink bg-ink px-2 py-1 font-mono text-[10px] text-paper disabled:opacity-50"
        >
          {busy ? "…" : "title it"}
        </button>
      </form>
    );

  /* the title is the hero — the display face, same voice as your @name;
     the season number and bookkeeping whisper on the line under it */
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline gap-2.5">
        <h3
          className="min-w-0 truncate text-2xl font-extrabold lowercase leading-none tracking-tight text-ink"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {title}
        </h3>
        <button
          onClick={() => setEditing(true)}
          className="cta-underline shrink-0 font-mono text-[10px] tracking-widest text-smoke"
        >
          ✎
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[10px] tracking-widest text-smoke">
        <span className="bg-ink px-1.5 py-0.5 font-bold text-paper">
          s{index + 1}
        </span>
        <span>
          {eps} {eps === 1 ? "ep" : "eps"}
        </span>
        {filming && (
          <span className="flex items-center gap-1 text-flash">
            <span
              aria-hidden
              className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-flash"
            />
            now filming
          </span>
        )}
      </div>
    </div>
  );
}

export default function FilmRolls({
  frames,
  rollNames,
  only,
}: {
  /** every stamped hang, oldest first */
  frames: Frame[];
  rollNames: Record<number, string | null>;
  /** render just this one season, but keep the true global index so retitle
   *  still maps to the right row (the switcher scopes with this) */
  only?: string;
}) {
  if (frames.length === 0) return null;

  // group chronological frames into calendar seasons
  const seasons: { key: string; frames: Frame[] }[] = [];
  for (const f of frames) {
    const key = seasonOf(new Date(f.startsAt));
    const last = seasons[seasons.length - 1];
    if (last && last.key === key) last.frames.push(f);
    else seasons.push({ key, frames: [f] });
  }
  const currentSeason = seasonOf(new Date());

  // newest season on top — it's the one still filming
  return (
    <div className="flex flex-col gap-6">
      {seasons
        .map((s, index) => ({ ...s, index }))
        .reverse()
        .filter(({ key }) => !only || key === only)
        .map(({ key, frames: eps, index }) => {
          const filming = key === currentSeason;
          const rolls: (Frame | null)[][] = [];
          for (let i = 0; i < eps.length; i += ROLL_FRAMES)
            rolls.push(eps.slice(i, i + ROLL_FRAMES));
          if (filming) {
            const last = rolls[rolls.length - 1];
            rolls[rolls.length - 1] = [
              ...last,
              ...Array.from({ length: ROLL_FRAMES - last.length }, () => null),
            ];
          }
          const left = ROLL_FRAMES - (eps.length % ROLL_FRAMES || ROLL_FRAMES);
          return (
            <div key={key} className="flex flex-col gap-1.5">
              {/* when the switcher drives us (only), it owns the season
                  header + retitle — we just show the film */}
              {!only && (
                <SeasonTitle
                  index={index}
                  fallback={key}
                  name={rollNames[index] ?? null}
                  eps={eps.length}
                  filming={filming}
                />
              )}
              {rolls.map((roll, r) => (
                <Strip
                  key={r}
                  frames={roll}
                  latest={filming && r === rolls.length - 1}
                />
              ))}
              {filming && left > 0 && (
                <p className="font-mono text-[10px] tracking-widest text-smoke">
                  {left} {left === 1 ? "frame" : "frames"} left on this roll ✶
                  show up
                </p>
              )}
            </div>
          );
        })}
    </div>
  );
}
