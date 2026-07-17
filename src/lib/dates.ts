/** All human-readable dates render in the CLUB's timezone — this is a
 *  single-city product, and the server (UTC on railway) must never leak
 *  its own clock into "7pm" copy. NEXT_PUBLIC_TZ overrides per deploy. */

export const APP_TZ = process.env.NEXT_PUBLIC_TZ || "America/New_York";

const lower = (s: string) => s.toLowerCase();

export const fmtDate = (d: Date) =>
  lower(
    d.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      timeZone: APP_TZ,
    }),
  );

export const fmtTime = (d: Date) =>
  lower(
    d.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: APP_TZ,
    }),
  ).replace(" ", "");

export const fmtMonth = (d: Date) =>
  lower(
    d.toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
      timeZone: APP_TZ,
    }),
  );

export const fmtShort = (d: Date) =>
  lower(
    d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: APP_TZ,
    }),
  );

/** Calendar parts of an instant, in the club's timezone. */
export function tzParts(d: Date | string | number) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: APP_TZ,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    hour12: false,
    weekday: "short",
  }).formatToParts(new Date(d));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return {
    year: Number(get("year")),
    month: Number(get("month")) - 1, // 0-indexed like Date#getMonth
    day: Number(get("day")),
    hour: Number(get("hour")) % 24, // Intl can return 24 for midnight
    weekday: get("weekday"), // "Sun".."Sat"
  };
}
