/** Copy speaks the clock's language — a 7am run club is "the morning",
 *  a 2pm picnic is "the afternoon", a 10pm rave is "the night".
 *  One mapping, client-safe, used everywhere copy used to assume
 *  every event was a party after dark. */
export type Daypart = "morning" | "afternoon" | "evening" | "night";

export function daypart(d: Date | string | number): Daypart {
  const h = new Date(d).getHours();
  if (h >= 5 && h < 12) return "morning";
  if (h < 17) return "afternoon";
  if (h < 21) return "evening";
  return "night";
}
