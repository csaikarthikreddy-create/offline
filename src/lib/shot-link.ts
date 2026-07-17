import { sign, verify } from "./secrets";

/** Capability link for ONE shot — lets WhatsApp's media fetcher (no cookie)
 *  pull exactly the print we're sending its owner, nothing else. The token
 *  is scoped to the rsvp id and never expires on its own; it grants one
 *  image, to whoever holds the message it was sent in. */

export function shotLinkToken(rsvpId: string) {
  return sign("shot-link", rsvpId);
}

export function verifyShotLinkToken(rsvpId: string, token: string) {
  return verify("shot-link", rsvpId, token);
}
