import { db } from "./db";

/** offline usernames: typed stem → as short as possible.
 *  max 8, letters+digits only, no dots, no roles. */

export const USERNAME_MAX = 8;
const USERNAME_RE = /^[a-z][a-z0-9]{2,7}$/;

const WORDS = [
  "flash", "grain", "dark", "iso", "nox", "polar", "reel", "glow",
  "haze", "snap", "zine", "ink", "arc", "beam", "raw", "fade",
  "lux", "dev", "exp", "pop", "lit", "cam", "cut", "off",
  "one", "shot", "nite", "warm", "soft", "late", "dust", "blur",
];

const rand = (lo: number, hi: number) =>
  lo + Math.floor(Math.random() * (hi - lo + 1));

const pick = <T>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

/** Strip to clean short stem: lowercase alphanum, max 8. */
export function cleanStem(raw: string) {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, USERNAME_MAX);
}

/** Old dotted handles → first name-ish word, drop guest/host roles. */
export function stemFromLegacy(name: string) {
  let s = name.toLowerCase();
  s = s.replace(/\.(guest|host)\d*$/i, "");
  s = s.replace(/(guest|host)\d*$/i, "");
  s = s.replace(/gues\d*$/i, ""); // mangled truncations like gusgues1
  const first = s.split(/[._-]+/).find((p) => p.length >= 2) ?? s;
  return cleanStem(first) || cleanStem(name);
}

export function isValidUsername(name: string) {
  return name.length >= 3 && name.length <= USERNAME_MAX && USERNAME_RE.test(name);
}

/** Old handles with dots / length > 8 / role suffixes need a remint. */
export function needsRemint(name: string) {
  if (!isValidUsername(name)) return true;
  if (/(guest|host)\d*$/i.test(name)) return true;
  if (/gues\d+$/i.test(name)) return true;
  return false;
}

function mint(): string {
  const roll = Math.random();
  let name: string;
  if (roll < 0.5) {
    name = `${pick(WORDS)}${rand(1, 99)}`;
  } else if (roll < 0.8) {
    name = `iso${rand(10, 99)}`;
  } else {
    name = `${pick(["nox", "lux", "raw", "dev", "exp", "off", "cam"])}${rand(1, 99)}`;
  }
  return name.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, USERNAME_MAX);
}

async function free(name: string, exceptUserId?: string) {
  const taken = await db.user.findUnique({ where: { name } });
  return !taken || taken.id === exceptUserId;
}

/** Prefer the typed stem; if taken, trim + digits until it fits in 8. */
export async function uniqueFromHint(hint?: string, exceptUserId?: string) {
  const stem = hint ? cleanStem(hint) : "";
  if (stem.length >= 3 && isValidUsername(stem) && (await free(stem, exceptUserId))) {
    return stem;
  }
  if (stem.length >= 2) {
    for (let n = 1; n < 1000; n++) {
      const suffix = String(n);
      const room = USERNAME_MAX - suffix.length;
      if (room < 2) break;
      const name = `${stem.slice(0, room)}${suffix}`;
      if (isValidUsername(name) && (await free(name, exceptUserId))) return name;
    }
  }
  return uniqueUsername(exceptUserId);
}

/** Pure random mint when no hint. */
export async function uniqueUsername(exceptUserId?: string) {
  for (let i = 0; i < 64; i++) {
    const name = mint();
    if (isValidUsername(name) && (await free(name, exceptUserId))) return name;
  }
  throw new Error("couldn't mint a username. try again.");
}
