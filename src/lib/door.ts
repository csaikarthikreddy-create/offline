import { createHmac } from "crypto";

/** Rotating door QR: HMAC(eventId : 30s-window). The QR on the host's phone
 *  re-renders every rotation; a scanned token is valid for the current window
 *  ±1 (so a QR scanned at the boundary still admits a knock). Fallback: the
 *  host's typed secret code. Host must still stamp the guest in person. */

/** Knocks older than this drop off the host queue. */
export const KNOCK_TTL_MS = 3 * 60_000;

const WINDOW_MS = 30_000;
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
  return [window, window - 1, window + 1].some(
    (w) => tokenFor(eventId, w) === token,
  );
}
