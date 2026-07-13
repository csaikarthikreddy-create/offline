/** The night's door clock — client-safe (no db imports), one source of
 *  truth for server gates (eventPhase, checkInAtDoor, saveShot) and the
 *  client CTAs that mirror them. */

/** How early the door opens before the listed start. */
export const DOORS_OPEN_BEFORE_MS = 60 * 60 * 1000;
/** How long after the start the door (and the one shot) stay open. */
export const DOORS_CLOSE_AFTER_MS = 6 * 60 * 60 * 1000;
/** Remote rsvps close just after start — after that, the door code is the
 *  only way onto the list (walk-ins prove they're actually there). */
export const RSVP_CLOSE_AFTER_MS = 15 * 60 * 1000;
