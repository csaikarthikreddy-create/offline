/** The game layer, derived — stamps, rolls, misprints, levels.
 *  Nothing here is farmable: every artifact traces to a night that
 *  actually happened, and circumstance (not grinding) makes rare ones.
 *  Pure functions where possible so the client can share the logic. */

import { daypart } from "./daypart";
import { fmtShort, tzParts } from "./dates";

// ---------- circumstance stamps ----------

export interface Stamp {
  id: string;
  /** drawn glyph — house style, never an OS emoji */
  glyph: string;
  label: string;
  sub: string;
  /** rare stamps get the pink ink */
  rare: boolean;
  /** an episode stamp — one per night, always unique, never aggregated */
  ep?: boolean;
  /** which passport page this lands on — one season, one page */
  season?: string;
}

/** Moon phase without an API: days since a known new moon, mod the synodic
 *  month. Close enough for a passport stamp. */
export function isFullMoon(d: Date): boolean {
  const knownNew = Date.UTC(2000, 0, 6, 18, 14);
  const synodic = 29.53058867;
  const days = (+d - knownNew) / 86400000;
  const phase = ((days % synodic) + synodic) % synodic;
  return Math.abs(phase - synodic / 2) < 1; // within ~a day of full
}

interface StampNight {
  eventId: string;
  title: string;
  startsAt: Date;
  guestNumber: number | null; // null = hosted
  isHost: boolean;
}

/** Every stamp this user's nights have earned, newest circumstances last.
 *  One entry/shot pair per night lives on the ticket already — the passport
 *  collects the CIRCUMSTANCES: what made that night that night. */
export function stampsFor(nights: StampNight[], memberNo: number): Stamp[] {
  const stamps: Stamp[] = [];
  const fmt = fmtShort;

  if (memberNo <= 100)
    stamps.push({
      id: "founding",
      glyph: "№",
      label: `member ${String(memberNo).padStart(4, "0")}`,
      sub: "founding hundred",
      rare: true,
      // the founding stamp opens the book — it lands on the first page
      season: seasonOf(nights[0]?.startsAt ?? new Date()),
    });

  for (const n of nights) {
    const d = n.startsAt;
    // all calendar checks read the club's clock, never the server's
    const p = tzParts(d);
    const month = p.month;
    const date = p.day;
    const part = daypart(d);
    const season = seasonOf(d);

    // the episode itself — one stamp per night: the name, the date, and a
    // glyph for HOW it happened. common circumstances live on this die as
    // ink flavor; only the unfarmable ones earn their own rare stamp.
    const glyph = n.isHost
      ? "♛"
      : part === "morning"
        ? "☼"
        : p.hour >= 23 || p.hour < 4
          ? "☾"
          : p.weekday === "Sun"
            ? "☕"
            : "✶";
    stamps.push({
      id: `ep-${n.eventId}`,
      glyph,
      label: n.title,
      sub: fmt(d),
      rare: false,
      ep: true,
      season,
    });

    if (n.guestNumber === 1)
      stamps.push({
        id: `first-${n.eventId}`,
        glyph: "①",
        label: "first yes",
        sub: fmt(d),
        rare: true,
        season,
      });
    if (isFullMoon(d))
      stamps.push({
        id: `moon-${n.eventId}`,
        glyph: "●",
        label: "full moon",
        sub: fmt(d),
        rare: true,
        season,
      });
    if (month === 9 && date === 31)
      stamps.push({
        id: `hallow-${n.eventId}`,
        glyph: "◍",
        label: "halloween",
        sub: String(p.year),
        rare: true,
        season,
      });
    if (month === 11 && date === 31)
      stamps.push({
        id: `nye-${n.eventId}`,
        glyph: "✶",
        label: "new year's eve",
        sub: String(p.year),
        rare: true,
        season,
      });
    if ((month === 5 && date >= 20 && date <= 22) || (month === 11 && date >= 20 && date <= 22))
      stamps.push({
        id: `solstice-${n.eventId}`,
        glyph: "◉",
        label: "solstice",
        sub: fmt(d),
        rare: true,
        season,
      });
  }
  return stamps;
}

// ---------- rolls: 12 frames, seasons of your life ----------

export const ROLL_FRAMES = 12;

export function seasonOf(d: Date): string {
  const p = tzParts(d);
  const m = p.month;
  const yr = `'${String(p.year).slice(2)}`;
  if (m === 11 || m <= 1) return `winter ${yr}`;
  if (m <= 4) return `spring ${yr}`;
  if (m <= 7) return `summer ${yr}`;
  return `fall ${yr}`;
}

// ---------- misprints: the develop lottery ----------

export type Misprint = "leak" | "flare" | "ghost" | null;

/** Deterministic at develop time — nobody picks it, nobody re-rolls it.
 *  ~8% of prints come out special; the seed is the shot's identity. */
export function misprintFor(userId: string, eventSlug: string): Misprint {
  let h = 0;
  const s = `${userId}:${eventSlug}`;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  const r = Math.abs(h) % 100;
  if (r < 3) return "leak"; // warm light bleed up one edge
  if (r < 6) return "flare"; // hot flash bloom in a corner
  if (r < 8) return "ghost"; // faint double-strike offset
  return null;
}

export const MISPRINT_LABEL: Record<Exclude<Misprint, null>, string> = {
  leak: "light leak",
  flare: "lens flare",
  ghost: "double strike",
};

// ---------- streaks: momentum, not grinding ----------

/** Consecutive weeks you've walked into at least one hang, counting back
 *  from now. The current week is a grace week — it doesn't break the streak
 *  until it ends, so "3 weeks running" holds Monday morning. Weeks start
 *  Monday (epoch was a Thursday, hence the +4 offset). */
export function weekStreak(
  dates: (Date | string | number)[],
  now: Date | number = new Date(),
): number {
  const wk = (d: Date | string | number) =>
    Math.floor((+new Date(d) / 86400000 + 4) / 7);
  const attended = new Set(dates.map(wk));
  const thisWeek = wk(now);
  // start from the latest week you actually showed up (this week or, if you
  // haven't yet, last week — the grace)
  let w = attended.has(thisWeek)
    ? thisWeek
    : attended.has(thisWeek - 1)
      ? thisWeek - 1
      : null;
  if (w === null) return 0;
  let streak = 0;
  while (attended.has(w)) {
    streak += 1;
    w -= 1;
  }
  return streak;
}

// ---------- relationship levels ----------

/** Co-presence ladder — advanced only by being in the same room again. */
export function levelName(hangs: number): string | null {
  if (hangs >= 10) return "day ones";
  if (hangs >= 5) return "your people";
  if (hangs >= 3) return "a pattern";
  if (hangs >= 2) return "not a coincidence";
  return null;
}
