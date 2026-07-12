import { createHmac } from "crypto";

/** Rotating door QR: HMAC(eventId : 30s-window). The QR on the host's phone
 *  re-renders every rotation; a scanned token stays valid for several minutes
 *  so guests can sign in first. Fallback: the host's typed secret code. */

const WINDOW_MS = 30_000;
/** How many past windows still admit a scan (30s each → 10 = 5 min grace). */
const WINDOWS_BACK = 10;
const secret = () => process.env.SESSION_SECRET ?? "dev-secret-change-me";

const tokenFor = (eventId: string, window: number) =>
  createHmac("sha256", secret())
    .update(`${eventId}:${window}`)
    .digest("hex")
    .slice(0, 16);

export function currentDoorToken(eventId: string) {
  const window = Math.floor(Date.now() / WINDOW_MS);
  return {
    token: tokenFor(eventId, window),
    secondsLeft: Math.ceil(((window + 1) * WINDOW_MS - Date.now()) / 1000),
  };
}

export function verifyDoorToken(eventId: string, token: string) {
  const window = Math.floor(Date.now() / WINDOW_MS);
  for (let w = window - WINDOWS_BACK; w <= window + 1; w++) {
    if (tokenFor(eventId, w) === token) return true;
  }
  return false;
}
