/** The game layer, derived — stamps, rolls, misprints, levels.
 *  Nothing here is farmable: every artifact traces to a night that
 *  actually happened, and circumstance (not grinding) makes rare ones.
 *  Pure functions where possible so the client can share the logic. */

import { daypart } from "./daypart";

// ---------- circumstance stamps ----------

export interface Stamp {
  id: string;
  /** drawn glyph — house style, never an OS emoji */
  glyph: string;
  label: string;
  sub: string;
  /** rare stamps get the flash ink */
  rare: boolean;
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
  const fmt = (d: Date) =>
    d
      .toLocaleDateString("en-US", { month: "short", day: "numeric" })
      .toLowerCase();

  if (memberNo <= 100)
    stamps.push({
      id: "founding",
      glyph: "№",
      label: `member ${String(memberNo).padStart(4, "0")}`,
      sub: "founding hundred",
      rare: true,
    });

  for (const n of nights) {
    const d = n.startsAt;
    const month = d.getMonth();
    const date = d.getDate();
    const part = daypart(d);

    if (n.isHost)
      stamps.push({
        id: `host-${n.eventId}`,
        glyph: "♛",
        label: "the house",
        sub: `hosted · ${fmt(d)}`,
        rare: false,
      });
    if (n.guestNumber === 1)
      stamps.push({
        id: `first-${n.eventId}`,
        glyph: "①",
        label: "first yes",
        sub: fmt(d),
        rare: true,
      });
    if (part === "morning")
      stamps.push({
        id: `dawn-${n.eventId}`,
        glyph: "☼",
        label: "dawn patrol",
        sub: fmt(d),
        rare: false,
      });
    if (d.getHours() >= 23 || d.getHours() < 4)
      stamps.push({
        id: `late-${n.eventId}`,
        glyph: "☾",
        label: "after hours",
        sub: fmt(d),
        rare: false,
      });
    if (isFullMoon(d))
      stamps.push({
        id: `moon-${n.eventId}`,
        glyph: "●",
        label: "full moon",
        sub: fmt(d),
        rare: true,
      });
    if (month === 9 && date === 31)
      stamps.push({
        id: `hallow-${n.eventId}`,
        glyph: "◍",
        label: "halloween",
        sub: String(d.getFullYear()),
        rare: true,
      });
    if (month === 11 && date === 31)
      stamps.push({
        id: `nye-${n.eventId}`,
        glyph: "✶",
        label: "new year's eve",
        sub: String(d.getFullYear()),
        rare: true,
      });
    if ((month === 5 && date >= 20 && date <= 22) || (month === 11 && date >= 20 && date <= 22))
      stamps.push({
        id: `solstice-${n.eventId}`,
        glyph: "◉",
        label: "solstice",
        sub: fmt(d),
        rare: true,
      });
    if (d.getDay() === 0)
      stamps.push({
        id: `sunday-${n.eventId}`,
        glyph: "☕",
        label: "sunday kind",
        sub: fmt(d),
        rare: false,
      });
  }
  return stamps;
}

// ---------- rolls: 12 frames, seasons of your life ----------

export const ROLL_FRAMES = 12;

export function seasonOf(d: Date): string {
  const m = d.getMonth();
  const yr = `'${String(d.getFullYear()).slice(2)}`;
  if (m === 11 || m <= 1) return `winter ${yr}`;
  if (m <= 4) return `spring ${yr}`;
  if (m <= 7) return `summer ${yr}`;
  return `fall ${yr}`;
}

/** Default roll title: the season(s) its 12 frames span. */
export function rollSeasonTitle(first: Date, last: Date): string {
  const a = seasonOf(first);
  const b = seasonOf(last);
  return a === b ? a : `${a} → ${b}`;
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

// ---------- relationship levels ----------

/** Co-presence ladder — advanced only by being in the same room again. */
export function levelName(hangs: number): string | null {
  if (hangs >= 10) return "day ones";
  if (hangs >= 5) return "your people";
  if (hangs >= 3) return "a pattern";
  if (hangs >= 2) return "not a coincidence";
  return null;
}
