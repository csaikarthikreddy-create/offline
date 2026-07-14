"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { daypart, type Daypart } from "@/lib/daypart";
import Logo from "./Logo";
import Mission from "./Mission";
import Poster from "./Poster";
import EventTint from "./EventTint";
import { Star } from "./SectionLabel";

const SPRING = { type: "spring", stiffness: 300, damping: 20 } as const;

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

/** The riso ink running past — the landing's one loud loop. Decorative:
 *  every word on it also appears in real copy below. */
function Ticker() {
  const line =
    "no feed ✶ no grid ✶ one shot ✶ phones down ✶ the reveal ✶ be there ✶ ";
  return (
    <div
      aria-hidden
      className="ticker-wrap border-y-4 border-ink bg-pink py-2 text-night"
    >
      <div className="ticker-track font-mono text-xs font-bold uppercase tracking-[0.3em]">
        <span className="pr-0">{line.repeat(3)}</span>
        <span className="pr-0">{line.repeat(3)}</span>
      </div>
    </div>
  );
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

/** The cold-visitor landing: the pitch, LOUD — and the product itself,
 *  a real poster, doing the talking. Signed-in users get the agent home. */
export default function Landing() {
  const reduced = useReducedMotion();
  // the demo — a real Poster render, same component the app ships
  const demoStart = new Date(Date.now() + 6 * 86400000);
  // ssr says "hang"; the visitor's own clock refines it after mount
  const [vibeWord, setVibeWord] = useState("hang");
  useEffect(() => setVibeWord(VIBE_WORD[daypart(new Date())]), []);

  const drop = (delay: number) => ({
    initial: reduced ? false : { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: { ...SPRING, delay: reduced ? 0 : delay },
  });

  return (
    <main className="relative flex-1">
      <EventTint accent="#ff2d92" accentB="#f6e39c" />
      <Ticker />
      <div className="relative mx-auto flex w-full max-w-xl flex-col gap-12 px-5 py-12 lg:max-w-6xl lg:px-10">
        <div className="flex flex-col gap-10 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:items-center lg:gap-16">
          {/* hero — the shout */}
          <header className="flex flex-col gap-6">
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
            <motion.div
              {...drop(0.24)}
              className="flex flex-wrap items-center gap-5"
            >
              <motion.div
                whileHover={reduced ? undefined : { scale: 1.04, rotate: -1 }}
                whileTap={{ scale: 0.96 }}
                transition={SPRING}
              >
                <Link
                  href="/join"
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
          </header>

          {/* the pitch is the product — one real poster, mid-shuffle,
              stickered like it came off a lamppost */}
          <motion.div
            {...drop(0.2)}
            className="relative mx-auto w-full max-w-sm lg:max-w-none"
          >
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
            <div className="rotate-2 border-2 border-ink shadow-[7px_7px_0_var(--color-butter)] transition-transform hover:rotate-1">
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

        <footer className="border-t-2 border-ink pt-4">
          <p className="text-center font-mono text-[10px] tracking-widest text-smoke">
            one page <Star className="text-smoke" /> one shot{" "}
            <Star className="text-smoke" /> no feed{" "}
            <Star className="text-smoke" /> no guilt
          </p>
        </footer>
      </div>
    </main>
  );
}
