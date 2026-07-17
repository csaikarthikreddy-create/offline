import { log } from "./log";

/** Content moderation seam for anything a user makes public — event titles,
 *  vibe words, chat. v1 ships a structural spam guard (link floods, absurd
 *  length) and a pluggable hook where a real classifier (an LLM moderation
 *  call, Perspective API, etc.) drops in without touching call sites.
 *
 *  Wire a real moderator once:
 *    setModerator(async (text) => (await classify(text)).flagged ? "reason" : null)
 */

type Moderator = (text: string, context: string) => Promise<string | null>;

let external: Moderator | null = null;
export function setModerator(fn: Moderator) {
  external = fn;
}

const URL_RE = /https?:\/\/|www\.|\b[\w-]+\.(com|net|org|io|xyz|ru|cn)\b/gi;

/** Structural checks that need no model — cheap, deterministic, always on. */
function structuralReason(text: string): string | null {
  const links = (text.match(URL_RE) ?? []).length;
  if (links >= 3) return "too many links";
  if (text.length > 2000) return "too long";
  // same char/emoji spammed 20+ times = a wall, not a message
  if (/(.)\1{19,}/.test(text)) return "looks like spam";
  return null;
}

/** Throws a friendly error when `text` shouldn't be published. Never throws
 *  from the external moderator failing — a broken classifier fails open with
 *  a logged warning rather than blocking every post. */
export async function assertClean(text: string, context = "content") {
  const structural = structuralReason(text);
  if (structural) {
    throw new Error(`that ${context} got held back ✶ ${structural}.`);
  }
  if (external) {
    try {
      const reason = await external(text, context);
      if (reason) throw new Error(`that ${context} got held back ✶ ${reason}.`);
    } catch (e) {
      // rethrow a real moderation rejection; swallow classifier outages
      if (e instanceof Error && e.message.includes("held back")) throw e;
      log.warn("moderator errored — failing open", { err: String(e) });
    }
  }
}
