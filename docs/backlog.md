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

**status: shipped.** `src/lib/door.ts` — HMAC(eventId : 30s-window), 10 windows
of grace (~5 min) so a scanned link still works while someone's phone loads.
`/api/qr/[slug]` serves the current token as an svg + the fallback secret code,
host-only. `DoorQR.tsx` polls every 3s and re-renders. `checkInAtDoor` accepts
either the token or the typed code. host stamping doesn't scale past ~30 people;
this doesn't need the host to do anything per guest.

## vouch chain (social door scaling, v2)

**why**: rotating qr solves "can someone screenshot the code and check in from
their couch" — it doesn't solve "let guests bring people who aren't on any
list." a vouch chain is the social layer on top: any already-checked-in guest
can admit one more, and it's traceable.

**how**:
- once checked in, a guest's ticket shows a small "bring someone" qr/code —
  same rotating-token mechanism as the door, but scoped to that guest
  (`voucherRsvpId` on the token payload instead of the door's static host key).
- scanning it checks the new person in directly (skips the rsvp list entirely)
  and creates their `Rsvp` row on the spot with `status: "in"`, `checkedInAt: now`,
  tagged `vouchedByRsvpId`.
- capacity still enforced — a vouch fails the same way a knock does once the
  event is full.
- the reveal / crowd list can show "brought by @name" as a light social credit,
  not a bouncer log.

**risks to design around before shipping**:
- griefing: a bad-actor guest could vouch strangers in past capacity intent —
  cap vouches per guest (e.g. 2) and/or require the host to pre-enable it
  per event ("open door" toggle).
- no consent from the host on who's actually in the room — the fine print /
  door code fallback already accepts this risk today, so this isn't a new
  category of risk, just a wider one.

**decision (jul 2026)**: v2. rotating qr covers the immediate "500 people, no
host bottleneck" problem; vouch chain is a nice-to-have social layer once
there's demand for guests bringing +1s that never rsvp'd.

## poster option scaling (fonts / effects / flairs / palettes)

**current shape (jul 2026)**: 8 title fonts, 5 text effects, 5 flairs, 8 paper
tints, 13 named palettes + free-hex vibe-driven colors. all flow through one
path: `DesignSpec` (llm-extracted or keyword-fallback) → `Poster.tsx` renders
tokens onto the fixed svg template. adding an option to any dimension is a
one-line addition to its list + (for fonts/effects) a css/style-object case —
never a new template.

**how to keep scaling without it becoming unmanageable**:
- **seasonal drop packs**: ship a themed bundle as pure data — e.g. a
  "halloween pack" = 1 font + 2 paper tints + 1 flair + a sticker or two,
  gated by date or an explicit vibe word ("spooky", "diwali", "holi"). no
  template changes, just registering more entries + an eligibility rule in
  the shuffle pool.
- **event-type-locked signatures**: let `eventType` (already extracted by the
  llm) bias which stickers/fonts are eligible — birthdays lean candles/confetti,
  network mixers lean grid/mono, so the "random" shuffle still feels art-directed
  instead of literally uniform-random.
- **per-city watermark flair**: enlarge the city motif (already built —
  pittsburgh bridge, golden gate, india gate, etc.) into a faint full-bleed
  background option, so location becomes its own flair dimension instead of
  only a small corner doodle.
- **per-word title coloring**: let the llm assign different accent/accentB
  splits per word or line for high-contrast multi-tone titles, instead of one
  flat color for the whole headline.
- **guardrail as the option count grows**: keep every dimension's eligibility
  data-driven (arrays/records, not branching code) so the shuffle pool and the
  llm's prompt enum both read from the same source of truth — never let a new
  option exist in only one of the two paths.

## host "about" section + instagram link (mvp-adjacent, small)

**question (jul 2026)**: should hosts get an optional about/details section,
or an insta link for "more details"?

**take**: yes to a single optional free-text "the fine print" block (parking,
what to bring, accessibility, theme dress code) — hosts keep asking the group
chat these; a small block under the logistics box answers them once. it's one
nullable column on Event + one textarea in EventEdit + one render block.

**insta link**: lean no for v1 — sending guests to instagram is the opposite
of the mission ("no feed"). if hosts need external context, the about block
covers it. revisit only if real hosts ask for it repeatedly.

## share poster to instagram story / post (v2, medium)

the poster capture pipeline (html-to-image → png) already exists for link
previews. an ig-story export = compose the 720×720 capture onto a 1080×1920
canvas (paper tint bg + event url + logo footer) client-side, then
`navigator.share({ files })` — on ios/android this opens the share sheet with
instagram stories as a target. no api keys, no meta app review. the same
canvas at 1080×1350 covers feed posts. worth doing when growth matters;
the "rip the poster" button already covers the manual path today.
