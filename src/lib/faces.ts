/** Deterministic face seed from a user id — same doodle everywhere until
 *  they earn a polaroid from a one shot. */

export function faceSeed(id: string) {
  let h = 1779033703;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 3432918353);
  return ((h >>> 0) % 997) + 1;
}
