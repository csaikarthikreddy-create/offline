/** In-memory sliding-window rate limiter — per-process, zero deps.
 *  Right-sized for the MVP's single instance; swap the Map for redis when
 *  there's more than one server. Fails open on key eviction, closed on flood. */

const hits = new Map<string, number[]>();

/** Throws a friendly error when `key` exceeds `max` calls per `windowMs`. */
export function rateLimit(
  key: string,
  max: number,
  windowMs: number,
  what = "that",
) {
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= max) {
    throw new Error(`easy ✶ too much ${what} at once. give it a minute.`);
  }
  arr.push(now);
  hits.set(key, arr);

  // keep the map from growing forever
  if (hits.size > 10_000) {
    for (const [k, v] of hits) {
      if (v.every((t) => now - t > windowMs)) hits.delete(k);
    }
  }
}
