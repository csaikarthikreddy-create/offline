/** Timezone correctness for an events product.
 *
 *  The agent emits a *naive* wall-clock ("2026-07-18T21:00:00" = the host's
 *  9pm). Stored blindly, `new Date(naive)` reads it in the SERVER's zone, so
 *  the true instant is wrong whenever the server isn't the host — and any
 *  client-side render (countdowns) shows a different time than the server.
 *
 *  The fix: interpret the wall-clock in the event's zone to get the correct
 *  UTC instant (stored), and format back in that same zone for display — so
 *  "9pm" means the venue's 9pm for every guest, wherever they're standing. */

export const DEFAULT_TZ = process.env.APP_TZ ?? "America/New_York";

/** The offset (ms) of `tz` at a given UTC instant, via the formatToParts
 *  round-trip trick — handles DST without a tz database. */
function tzOffsetMs(instant: number, tz: string): number {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const p = Object.fromEntries(
    dtf.formatToParts(new Date(instant)).map((x) => [x.type, x.value]),
  );
  const asIfUtc = Date.UTC(
    Number(p.year),
    Number(p.month) - 1,
    Number(p.day),
    Number(p.hour),
    Number(p.minute),
    Number(p.second),
  );
  return asIfUtc - instant;
}

/** Interpret a naive wall-clock string as local time in `tz`; return the true
 *  UTC instant. Falls back to plain parsing if the string isn't a bare
 *  wall-clock (e.g. it already carries a zone). */
export function wallClockToUtc(naive: string, tz: string = DEFAULT_TZ): Date {
  const m = naive.match(
    /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/,
  );
  if (!m || /[zZ]|[+-]\d{2}:?\d{2}$/.test(naive)) return new Date(naive);
  const [, Y, Mo, D, H, Mi, S] = m;
  const guess = Date.UTC(+Y, +Mo - 1, +D, +H, +Mi, +(S ?? 0));
  // apply the zone offset at that approximate instant (good enough across the
  // ~1h DST seam for event times)
  const offset = tzOffsetMs(guess, tz);
  return new Date(guess - offset);
}

/** Format an instant in a specific zone — the way every guest should see it. */
export function formatInZone(
  date: Date,
  tz: string = DEFAULT_TZ,
  opts: Intl.DateTimeFormatOptions = {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  },
): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: tz, ...opts }).format(date);
}

/** Convenience for an event row carrying its own zone. */
export function formatEventWhen(
  event: { startsAt: Date; timezone?: string | null },
  opts?: Intl.DateTimeFormatOptions,
): string {
  return formatInZone(event.startsAt, event.timezone ?? DEFAULT_TZ, opts);
}
