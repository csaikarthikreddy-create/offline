"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { renameRollAction } from "@/app/actions";
import { ROLL_FRAMES, rollSeasonTitle } from "@/lib/stamps";
import { SPRING } from "@/lib/motion";

/** Rolls of film — 12 hangs to a roll, seasons of your life.
 *  The strip is a real film strip: sprocket holes, dark frames waiting.
 *  A finished roll gets its season title, and you can retitle it like a
 *  chapter. Progress bars are for uploads; film advance is for lore. */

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
    /* frames stay thumb-size and the strip scrolls — you advance the film,
       it never shrinks to fit the phone */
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
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={f.shotSrc}
                    alt={f.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center font-mono text-[9px] text-paper/70">
                    {new Date(f.startsAt)
                      .toLocaleDateString("en-US", { month: "short", day: "numeric" })
                      .toLowerCase()
                      .replace(" ", "")}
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

function RollTitle({
  index,
  fallback,
  name,
  done,
}: {
  index: number;
  fallback: string;
  name: string | null;
  done: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name ?? "");
  const [busy, setBusy] = useState(false);
  const title = name || fallback;

  if (!done)
    return (
      <p className="font-mono text-[10px] tracking-widest text-smoke">
        roll {index + 1} · {fallback} · in progress
      </p>
    );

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
          aria-label={`title for roll ${index + 1}`}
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

  return (
    <p className="flex items-baseline gap-2 font-mono text-[10px] tracking-widest text-smoke">
      <span>
        roll {index + 1} ·{" "}
        <span className="text-ink" style={{ fontFamily: "var(--font-marker)", fontSize: 14 }}>
          {title}
        </span>
      </span>
      <button onClick={() => setEditing(true)} className="cta-underline">
        retitle
      </button>
    </p>
  );
}

export default function FilmRolls({
  frames,
  rollNames,
}: {
  /** every stamped hang, oldest first */
  frames: Frame[];
  rollNames: Record<number, string | null>;
}) {
  if (frames.length === 0) return null;

  const rolls: Frame[][] = [];
  for (let i = 0; i < frames.length; i += ROLL_FRAMES)
    rolls.push(frames.slice(i, i + ROLL_FRAMES));

  // newest roll on top — it's the one still advancing
  return (
    <div className="flex flex-col gap-5">
      {rolls
        .map((roll, index) => ({ roll, index }))
        .reverse()
        .map(({ roll, index }) => {
          const done = roll.length === ROLL_FRAMES;
          const padded: (Frame | null)[] = [
            ...roll,
            ...Array.from({ length: ROLL_FRAMES - roll.length }, () => null),
          ];
          const fallback = rollSeasonTitle(
            new Date(roll[0].startsAt),
            new Date(roll[roll.length - 1].startsAt),
          );
          return (
            <div key={index} className="flex flex-col gap-1.5">
              <RollTitle
                index={index}
                fallback={fallback}
                name={rollNames[index] ?? null}
                done={done}
              />
              <Strip frames={padded} latest={index === rolls.length - 1} />
              {!done && index === rolls.length - 1 && (
                <p className="font-mono text-[10px] tracking-widest text-smoke">
                  {ROLL_FRAMES - roll.length} frames left ✶ show up to advance
                </p>
              )}
            </div>
          );
        })}
    </div>
  );
}
