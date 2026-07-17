import { tzParts } from "./dates";

/** Copy speaks the clock's language — a 7am run club is "the morning",
 *  a 2pm picnic is "the afternoon", a 10pm rave is "the night".
 *  The hour is read in the CLUB's timezone, so a UTC server and a
 *  traveling member both call a 7pm hang "the evening". */
export type Daypart = "morning" | "afternoon" | "evening" | "night";

export function daypart(d: Date | string | number): Daypart {
  const h = tzParts(d).hour;
  if (h >= 5 && h < 12) return "morning";
  if (h < 17) return "afternoon";
  if (h < 21) return "evening";
  return "night";
}
