"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { SPRING } from "@/lib/motion";

/** The 30-second "here's the magic" for a brand-new member — three beats of
 *  the loop, shown once (localStorage-dismissed), so nobody lands on an
 *  agent box with no idea what this is. Ends in a real first move: an
 *  example prompt that rides straight to the agent, prefilled. Fades itself
 *  out after you've hosted. */
const BEATS = [
  { n: "01", stamp: "bg-pink text-night", head: "text one sentence.", body: "the agent turns it into a poster-grade invite. rsvp built in." },
  { n: "02", stamp: "bg-flash text-paper", head: "phones down at the door.", body: "one qr, exactly one shot. no retakes, no feed." },
  { n: "03", stamp: "bg-leaf text-paper", head: "12 hours later, it develops.", body: "everyone's shots at once — grainy, stamped, real." },
];
/** the first move, made easy — tap one and it lands in the agent, prefilled */
const TRY = [
  "tacos at mine, friday 7pm",
  "sunday morning run, 6 miles",
  "rooftop drinks saturday night",
];
const KEY = "offline-firstrun-dismissed";

export default function FirstRun() {
  const reduced = useReducedMotion();
  const router = useRouter();
  const [show, setShow] = useState(false);

  // client-only so SSR never flashes it; hidden once dismissed
  useEffect(() => {
    try {
      if (localStorage.getItem(KEY) !== "1") setShow(true);
    } catch {
      setShow(true);
    }
  }, []);

  const dismiss = () => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      /* private mode — just close it */
    }
    setShow(false);
  };

  // learning → doing: close the intro and hand the example to the agent,
  // prefilled, via the same ?say= channel the empty states use
  const tryOne = (say: string) => {
    dismiss();
    router.push(`/?say=${encodeURIComponent(say)}`);
  };

  return (
    <AnimatePresence>
      {show && (
        <motion.section
          initial={reduced ? false : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8, height: 0 }}
          transition={SPRING}
          className="overflow-hidden border-2 border-ink bg-paper/80 p-4 shadow-[5px_5px_0_var(--color-butter)]"
        >
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-ink">
              <span className="crayon crayon-wiggle mr-1.5 inline-block border border-ink bg-butter px-1 py-0.5 leading-none">
                ✶
              </span>
              welcome to offline
            </h2>
            <button
              onClick={dismiss}
              className="shrink-0 font-mono text-xs text-smoke transition-colors hover:text-ink"
            >
              got it ✕
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {BEATS.map((b, i) => (
              <motion.div
                key={b.n}
                initial={reduced ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...SPRING, delay: reduced ? 0 : 0.06 * i }}
                className="border-2 border-ink bg-paper p-3"
              >
                <span className={`inline-block px-2 py-0.5 font-mono text-xs font-bold tracking-widest ${b.stamp}`}>
                  {b.n}
                </span>
                <p className="mt-2 font-display text-base font-bold lowercase leading-tight text-ink">
                  {b.head}
                </p>
                <p className="mt-1 text-sm text-smoke">{b.body}</p>
              </motion.div>
            ))}
          </div>

          {/* the first move — tap one, it lands in the agent below */}
          <div className="mt-4 flex flex-col gap-2 border-t-2 border-hairline pt-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-smoke">
              try one ↓
            </p>
            <div className="flex flex-wrap gap-2">
              {TRY.map((t) => (
                <button
                  key={t}
                  onClick={() => tryOne(t)}
                  className="border-2 border-ink bg-paper px-3 py-1.5 text-left font-mono text-xs text-ink transition-colors hover:border-pink hover:bg-pink hover:text-night"
                >
                  “{t}”
                </button>
              ))}
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
