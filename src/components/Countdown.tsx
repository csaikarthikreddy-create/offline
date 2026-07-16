"use client";

import { useEffect, useState } from "react";

/** A live, ticking countdown to a target time — "3h 12m", "8m", "any second
 *  now". Used for the darkroom develop moment so the reveal feels imminent
 *  instead of a dead timestamp. Updates every second under a minute, every
 *  minute above it. */
function label(msLeft: number): string {
  if (msLeft <= 0) return "any second now";
  const s = Math.floor(msLeft / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h >= 1) return `${h}h ${m}m`;
  if (m >= 1) return `${m}m`;
  return `${s % 60}s`;
}

export default function Countdown({
  target,
  className = "",
}: {
  /** Date, ISO string, or ms timestamp */
  target: string | number | Date;
  className?: string;
}) {
  const at = +new Date(target);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const left = at - Date.now();
    // tick every second in the last minute, otherwise every 30s
    const period = left < 60_000 ? 1000 : 30_000;
    const id = setInterval(() => setNow(Date.now()), period);
    return () => clearInterval(id);
  }, [at, now === null ? 0 : Math.floor((at - now) / 60000)]);

  // SSR / first paint: no ticking value yet — render nothing to avoid mismatch
  if (now === null) return <span className={className} suppressHydrationWarning />;
  return (
    <span className={className} suppressHydrationWarning>
      {label(at - now)}
    </span>
  );
}
