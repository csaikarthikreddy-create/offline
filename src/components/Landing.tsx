"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { daypart, type Daypart } from "@/lib/daypart";
import { CATEGORIES } from "@/lib/categories";
import CategoryCard from "./CategoryCard";
import Logo from "./Logo";
import Mission from "./Mission";
import Poster from "./Poster";
import EventTint from "./EventTint";
import SiteFooter from "./SiteFooter";
import { SPRING } from "@/lib/motion";

/** The sticker word reads the visitor's clock — at 8am this place sells
 *  brunches and run clubs, at midnight it sells parties. */
const VIBE_WORD: Record<Daypart, string> = {
  morning: "brunch",
  afternoon: "hang",
  evening: "dinner",
  night: "party",
};

/** The literal front door: with a business number configured, the CTA is a
 *  real WhatsApp thread with the agent — no app, no signup form. Without
 *  one, it falls back to the in-app join flow. */
const WA_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, "");
const CTA_HREF = WA_NUMBER
  ? `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent("hey — ")}`
  : "/join";

/** The manifesto, hand-stamped — no marquee. Each rule slams onto the
 *  page like the entry stamp at the door: thunk, thunk, thunk, done.
 *  Static after landing; motion that ends is a feature, not a bug. */
const RULES = [
  { word: "no feed", ink: "var(--color-ink)" },
  { word: "no grid", ink: "var(--color-flash)" },
  { word: "one shot", ink: "var(--color-pink)" },
  { word: "phones down", ink: "var(--color-ink)" },
  { word: "the reveal", ink: "var(--color-flash)" },
];

function StampRun() {
  const reduced = useReducedMotion();
  return (
    <div
      aria-label="no feed, no grid, one shot, phones down, the reveal"
      className="flex flex-wrap items-center gap-x-1 gap-y-2 pt-2"
    >
      {RULES.map((r, i) => (
        <motion.span
          key={r.word}
          style={{ rotate: ((i * 41) % 11) - 5, borderColor: r.ink, color: r.ink }}
          initial={reduced ? false : { scale: 1.35, opacity: 0 }}
          animate={{ scale: 1, opacity: 0.9 }}
          transition={{ ...SPRING, delay: reduced ? 0 : 0.55 + i * 0.14 }}
          className="crayon -ml-1 rounded-full border-2 border-dashed px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-widest first:ml-0"
        >
          {r.word}
        </motion.span>
      ))}
    </div>
  );
}

/** Sticker bombing — tap anywhere on the hero, leave a mark. The page is
 *  a zine cover, not a billboard; visitors get to deface it a little.
 *  (It also rehearses the one gesture the whole product is named after.) */
// glyphs only — words made the graffiti read like more copy
const BOMB = ["✶", "♥", "☻", "✿", "☼", "★", "✌"];
const BOMB_BG = ["bg-butter", "bg-pink", "bg-paper", "bg-powder"];

interface Mark {
  id: number;
  x: number;
  y: number;
  label: string;
  bg: string;
  rot: number;
}

/** A sticker slapped on the demo poster — fixed inks, so the text stays
 *  dark on butter/pink in both themes. */
function Sticker({
  children,
  className,
  rotate,
  delay = 0,
}: {
  children: React.ReactNode;
  className: string;
  rotate: number;
  delay?: number;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.span
      style={{ rotate }}
      initial={reduced ? false : { opacity: 0, scale: 0.4 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ ...SPRING, delay }}
      className={`absolute z-10 border-2 border-ink px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-night shadow-[3px_3px_0_var(--color-ink)] ${className}`}
    >
      {children}
    </motion.span>
  );
}

export interface LandingStats {
  nights: number;
  shots: number;
  rsvps: number;
}

/** Social proof, but honest — real counts from the db, shown only once there
 *  are enough to mean something. Below the floor it renders nothing, so an
 *  empty product never brags. Numbers are tabular and zero-padded, per BRAND. */
function ProofBar({ stats }: { stats: LandingStats }) {
  const reduced = useReducedMotion();
  // a fresh install has nothing to prove — stay quiet under the floor
  if (stats.nights < 3) return null;

  const cells = [
    { n: stats.nights, label: "nights hosted" },
    ...(stats.shots > 0
      ? [{ n: stats.shots, label: "shots developed" }]
      : []),
    { n: stats.rsvps, label: "rsvps in" },
  ];

  return (
    <motion.section
      aria-label="offline by the numbers"
      initial={reduced ? false : { opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.5 }}
      transition={SPRING}
      className="grid grid-cols-3 divide-x-2 divide-ink border-2 border-ink bg-paper/70 backdrop-blur-[2px]"
    >
      {cells.map((c) => (
        <div key={c.label} className="flex flex-col items-center gap-1 px-3 py-5">
          <span className="tnum font-display text-3xl font-black leading-none text-ink sm:text-4xl">
            {c.n.toLocaleString("en-US")}
          </span>
          <span className="text-center font-mono text-[10px] uppercase tracking-[0.2em] text-smoke">
            {c.label}
          </span>
        </div>
      ))}
    </motion.section>
  );
}

/** The cold-visitor landing: the pitch, LOUD — and the product itself,
 *  a real poster, doing the talking. Signed-in users get the agent home. */
export default function Landing({ stats }: { stats?: LandingStats }) {
  const reduced = useReducedMotion();
  // the demo — a real Poster render, same component the app ships
  const demoStart = new Date(Date.now() + 6 * 86400000);
  // ssr says "hang"; the visitor's own clock refines it after mount
  const [vibeWord, setVibeWord] = useState("hang");
  useEffect(() => setVibeWord(VIBE_WORD[daypart(new Date())]), []);

  // sticker bombing — capped so the page stays a zine, not a landfill
  const [marks, setMarks] = useState<Mark[]>([]);
  const bomb = (e: React.PointerEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest("a, button, input, textarea")) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setMarks((m) => {
      const id = (m[m.length - 1]?.id ?? 0) + 1;
      return [
        ...m.slice(-24),
        {
          id,
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          label: BOMB[id % BOMB.length],
          bg: BOMB_BG[id % BOMB_BG.length],
          rot: ((id * 47) % 25) - 12,
        },
      ];
    });
  };

  const drop = (delay: number) => ({
    initial: reduced ? false : { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: { ...SPRING, delay: reduced ? 0 : delay },
  });

  return (
    <main className="relative flex-1">
      <EventTint accent="#ff2d92" accentB="#f6e39c" />
      <div
        onPointerDown={bomb}
        className="relative mx-auto flex w-full max-w-xl flex-col gap-9 px-5 py-9 lg:max-w-6xl lg:px-10"
      >
        {/* the marks visitors leave — session-only graffiti */}
        {marks.map((m) => (
          <motion.span
            key={m.id}
            aria-hidden
            initial={reduced ? false : { scale: 1.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={SPRING}
            style={{ left: m.x, top: m.y, rotate: m.rot }}
            className={`pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 border-2 border-ink px-1.5 py-1 text-sm font-bold leading-none text-night shadow-[2px_2px_0_var(--color-ink)] ${m.bg}`}
          >
            {m.label}
          </motion.span>
        ))}
        <div className="flex flex-col gap-10 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:items-center lg:gap-16">
          {/* hero — the shout */}
          <header className="flex flex-col gap-4">
            <motion.div {...drop(0)} className="text-ink">
              <Logo size="hero" />
            </motion.div>
            <motion.h2
              {...drop(0.08)}
              className="font-display text-[clamp(2.8rem,11vw,5.5rem)] font-black leading-[0.95] tracking-tight text-ink"
            >
              text one sentence.
              <br />
              get a{" "}
              <motion.span
                key={vibeWord}
                style={{ rotate: -2 }}
                className="inline-block bg-pink px-3 text-night"
                whileHover={reduced ? undefined : { rotate: 2, scale: 1.04 }}
                transition={SPRING}
              >
                {vibeWord}
              </motion.span>
              .
            </motion.h2>
            <motion.p
              {...drop(0.16)}
              className="font-quote text-lg italic text-smoke"
            >
              phones down at the door ✶ it all develops 12 hours later.
            </motion.p>
            <StampRun />
            <motion.div
              {...drop(0.24)}
              className="flex flex-wrap items-center gap-3.5"
            >
              <motion.div
                whileHover={reduced ? undefined : { scale: 1.04, rotate: -1 }}
                whileTap={{ scale: 0.96 }}
                transition={SPRING}
              >
                <Link
                  href={CTA_HREF}
                  className="block border-4 border-ink bg-pink px-7 py-4 text-lg font-black text-night shadow-[6px_6px_0_var(--color-ink)] transition-colors hover:bg-butter"
                >
                  text me your plans →
                </Link>
              </motion.div>
              <Link
                href="/discover"
                className="cta-underline font-mono text-sm text-smoke"
              >
                see what&apos;s on
              </Link>
            </motion.div>
            {WA_NUMBER && (
              <motion.p
                {...drop(0.3)}
                className="font-mono text-[10px] tracking-widest text-smoke"
              >
                ✶ that button opens whatsapp. one sentence in the chat = the
                whole event page back, poster and all.
              </motion.p>
            )}
            <motion.p
              {...drop(0.4)}
              className="font-mono text-[11px] tracking-widest text-smoke"
            >
              psst — tap anywhere ✶ leave a mark
            </motion.p>
          </header>

          {/* the pitch is the product — one real poster, mid-shuffle,
              stickered like it came off a lamppost */}
          <motion.div
            {...drop(0.2)}
            className="relative mx-auto w-full max-w-sm lg:max-w-none"
          >
            {/* stickers pin to the poster frame itself — anchored any higher
                and they land on the caption below */}
            <div className="relative rotate-2 border-2 border-ink shadow-[7px_7px_0_var(--color-butter)] transition-transform hover:rotate-1">
              <Sticker className="-left-2 -top-3 bg-butter" rotate={-6} delay={0.5}>
                no retakes ✶
              </Sticker>
              <Sticker
                className="-right-2 -bottom-2 bg-pink"
                rotate={3}
                delay={0.65}
              >
                12h reveal
              </Sticker>
              <Poster
                title="dumplings at dusk"
                startsAt={demoStart}
                stylePack="tape"
                vibe="steamy, loud, gold"
                address="hill district, pittsburgh"
                spotsLeft={3}
                capacity={24}
                byob
                palette={{ accent: "#5aa9e6", accentB: "#ff8a5c" }}
                titleFont="shrikhand"
                textEffect="riso3d"
                paperTint="peach"
                flair="rays"
              />
            </div>
            <p
              className="mt-4 rotate-1 text-center text-xl leading-none text-smoke"
              style={{ fontFamily: "var(--font-marker)" }}
            >
              ↑ a real invite. one sentence made this.
            </p>
          </motion.div>
        </div>

        {/* browse by scene — every card is a door into a category page */}
        <section aria-label="browse by category">
          <p className="mb-3 font-mono text-[10px] font-bold uppercase tracking-[0.3em] text-smoke">
            ✶ pick your scene
          </p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {CATEGORIES.map((c, i) => (
              <CategoryCard key={c.id} category={c} rotate={((i * 37) % 5) - 2} />
            ))}
          </div>
        </section>

        {stats && <ProofBar stats={stats} />}

        <Mission />

        {/* the loop — three flyer scraps, not a feature grid */}
        <section aria-label="how it works" className="lg:grid lg:grid-cols-3 lg:gap-8">
          {(
            [
              {
                n: "01",
                stamp: "bg-pink text-night",
                rot: -1,
                head: "the page is the poster.",
                body: "one sentence in, poster-grade invite out ✶ rsvp built in.",
              },
              {
                n: "02",
                stamp: "bg-flash text-paper",
                rot: 1,
                head: "one shot at the door.",
                body: "the qr unlocks exactly one capture. no retakes, no gallery.",
              },
              {
                n: "03",
                stamp: "bg-leaf text-paper",
                rot: -2,
                head: "12 hours later: the reveal.",
                body: "everyone's shots develop at once. grainy, stamped, real.",
              },
            ] as const
          ).map((s, i) => (
            <motion.article
              key={s.n}
              style={{ rotate: s.rot }}
              initial={reduced ? false : { opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ ...SPRING, delay: reduced ? 0 : i * 0.1 }}
              className="mb-5 border-2 border-ink bg-paper/80 p-5 shadow-[5px_5px_0_var(--color-butter)] backdrop-blur-[2px] lg:mb-0"
            >
              <span
                className={`inline-block px-2 py-0.5 font-mono text-xs font-bold tracking-widest ${s.stamp}`}
              >
                {s.n}
              </span>
              <p className="mt-3 text-base">
                <span className="font-display text-lg font-bold">{s.head}</span>{" "}
                <span className="text-smoke">{s.body}</span>
              </p>
            </motion.article>
          ))}
        </section>

        <SiteFooter />
      </div>
    </main>
  );
}
