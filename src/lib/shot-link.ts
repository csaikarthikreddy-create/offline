import { createHmac, timingSafeEqual } from "crypto";

/** Capability link for ONE shot — lets WhatsApp's media fetcher (no cookie)
 *  pull exactly the print we're sending its owner, nothing else. The token
 *  is scoped to the rsvp id and never expires on its own; it grants one
 *  image, to whoever holds the message it was sent in. */
const secret = () => process.env.SESSION_SECRET ?? "dev-secret-change-me";

export function shotLinkToken(rsvpId: string) {
  return createHmac("sha256", secret())
    .update(`shot-link:${rsvpId}`)
    .digest("hex")
    .slice(0, 24);
}

export function verifyShotLinkToken(rsvpId: string, token: string) {
  const expected = shotLinkToken(rsvpId);
  if (token.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(token), Buffer.from(expected));
}
