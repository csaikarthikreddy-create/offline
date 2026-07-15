"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { SPRING } from "@/lib/motion";

/** The wait, staged — a red-safelight darkroom with a real timer.
 *  The reveal is appointment viewing; this page is the appointment. */

const RED = "#ff5a47";

function remaining(to: number) {
  const ms = Math.max(0, to - Date.now());
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function Darkroom({
  developsAt,
  slug,
  title,
}: {
  developsAt: string; // ISO
  slug: string;
  title: string;
}) {
  const reduced = useReducedMotion();
  const target = +new Date(developsAt);
  const [clock, setClock] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => {
      setClock(remaining(target));
      if (target - Date.now() <= 0) window.location.reload();
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [target]);

  return (
    <main
      className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-16 text-center"
      style={{ background: "#140404", color: RED }}
    >
      <p className="font-mono text-[10px] tracking-[0.3em] opacity-80">
        ✶ darkroom · safelight on ✶
      </p>
      <h1
        className="max-w-sm text-3xl font-extrabold lowercase leading-tight"
        style={{ fontFamily: "var(--font-display)" }}
      >
        {title} is developing
      </h1>
      <motion.p
        initial={reduced ? false : { scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={SPRING}
        className="tnum font-mono text-6xl font-bold tracking-tight"
        aria-live="off"
      >
        {clock ?? "—:—:—"}
      </motion.p>
      <p className="max-w-xs font-quote text-sm italic opacity-80">
        every one shot surfaces at once. don&apos;t open the door — you&apos;ll
        fog the roll.
      </p>
      <Link
        href={`/e/${slug}`}
        className="border-2 px-4 py-2 font-mono text-xs tracking-widest transition-colors hover:bg-[#2a0a0a]"
        style={{ borderColor: RED, color: RED }}
      >
        ← back to the page
      </Link>
    </main>
  );
}
