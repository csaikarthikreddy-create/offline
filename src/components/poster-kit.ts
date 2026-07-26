"use client";

import { useLayoutEffect, useRef, useState } from "react";

/** Shared plumbing for the code-drawn poster templates — the 720-coordinate
 *  system + a scale-to-fit hook, so every template rips to PNG identically
 *  and fills whatever square frame it lands in (event page, discover card). */

export const POSTER_SIZE = 720;

export function usePosterScale() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.53); // ~ a phone; corrected pre-paint
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => setScale(el.clientWidth / POSTER_SIZE);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { rootRef, scale };
}

export const fmtDate = (d: Date) =>
  d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

export const fmtTime = (d: Date) =>
  d
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    .replace(" ", "");

/** the status line every template shows in its own voice */
export function spotsLine(spotsLeft: number, capacity: number, startsAt: Date) {
  const over = +startsAt < Date.now();
  if (over) return "that's a wrap";
  if (spotsLeft <= 0) return "sold out · waitlist open";
  return `${spotsLeft} spots left`;
}
