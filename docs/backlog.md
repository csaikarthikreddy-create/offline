# backlog — parked ideas

## anonymous "maybe" rsvp (no account)

**why**: a "maybe" shouldn't cost a signup. lower the wall; capture identity only
when commitment is real (the yes).

**how**:
- first visit already sets an anonymous session cookie; a "maybe" tap records
  that anonymous id against the event (new `AnonMaybe { id, eventId, anonId }`
  table or a status row keyed on the cookie id).
- anonymous maybes do NOT appear on the guest list — the list stays names-only.
- the host sees one aggregate line instead: `+3 manifesting from the shadows.`
- if the lurker later taps "yes", the join flow runs and their anonymous maybe
  converts to a named rsvp (match on the cookie id, delete the anon row).

**open questions**:
- capacity math: anonymous maybes never hold a spot.
- notifications: they can't be reminded (no phone) — acceptable; the maybe is
  a signal for the host, not a commitment channel.

**decision (jul 2026)**: ship later — the one-tap join is already near-frictionless;
not worth a second identity system in the mvp.

## door check-in at scale (rotating qr)

the door screen's qr self-checks-in guests; rotate the token every ~60s so a
screenshot sent to someone at home dies in a minute. geofence (~150m) as a soft
second factor on the typed-code fallback. host stamping doesn't scale past ~30.
