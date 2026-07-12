# offline

text one sentence → get a beautiful event page → share the link → real RSVPs →
**One Shot** at the party → the **Reveal** next morning → taps turn strangers into
your people.

An agent-first MVP: the agent is the interface, every feature is an
agent-callable tool, and the human UI is just a second caller of the same
functions.

## run it

```bash
npm install          # also runs `prisma generate`
npm run db:push      # creates prisma/dev.db (SQLite)
npm run dev          # http://localhost:3000
```

`.env`:

| var | required | notes |
|---|---|---|
| `DATABASE_URL` | yes | `file:./dev.db` for local SQLite; a Postgres URL in prod |
| `SESSION_SECRET` | yes | signs session cookies + rotating door QR tokens |
| `ANTHROPIC_API_KEY` | no | enables the real agent (Claude Opus 4.8 tool-use loop). Without it a deterministic fallback handles the core host flow, so the demo works keyless. |
| `AGENT_MODEL` | no | defaults to `claude-opus-4-8` |
| `GEMINI_API_KEY` | no | enables LLM design-spec extraction (palette, mood, layout from the host's sentence). Without it a keyword fallback picks palette tokens from the title. |
| `DESIGN_LLM_MODEL` | no | defaults to `gemini-2.5-flash` |

The scheduler (day-of reminders, morning-after reveals) is `GET /api/cron` —
point a Vercel cron at it, or `curl localhost:3000/api/cron` in dev. The host
also has a "develop the shots now" escape hatch on the event page.

## the demo (30 seconds)

1. `/` → enter name + phone → text the agent: *"game night friday, my place, 8 people"*
2. agent asks *address? time?* → answer → the poster page appears with the link + door code
3. open the link → tap **i'm in** → get **№ 002/8** → scratch the address
4. at the door: host opens `/e/<slug>/door` (rotating QR); guests scan or type the code → their One Shot unlocks → one capture, no retakes
5. next morning (or host's escape hatch): the Reveal — shots develop, taps open for 3 days, mutual tap → the agent privately asks both → numbers shared only on a double yes

## architecture

```
src/
  lib/
    services.ts        ← every feature, implemented once
    agent/tools.ts     ← typed tool registry (name/description/zod/execute)
    agent/run.ts       ← Claude tool-use loop + keyless fallback
    events.ts          ← emit(): append-only domain-event log (ActivityLog)
    notify.ts          ← triggers → delivery adapters (in-app now; sms/push later)
    session.ts         ← phone-first identity, signed cookie
    door.ts            ← rotating HMAC door tokens (30s windows)
    stylepacks.ts      ← the 3 poster packs (riso / gig flyer / 70s program)
  app/
    actions.ts         ← server actions: session + service call, nothing else
    api/               ← polling state, door QR, cron tick
    page.tsx           ← the landing IS the agent chat
    e/[slug]/…         ← event page, door, checkin, shot, reveal
  components/          ← Poster (generative SVG), EventLive, ScratchCard, …
prisma/schema.prisma   ← User/Event/Rsvp/ChatMessage/Tap/Connection/ActivityLog
```

### how the agent layer works

- **One implementation per feature** in `lib/services.ts`. The UI calls it
  through a server action; the agent calls it through a tool. Neither owns it.
- **The tool registry** (`lib/agent/tools.ts`) is an array of
  `{ name, description, schema (zod), execute(ctx, input) }`. The definitions
  double as documentation, and `agent/run.ts` maps them 1:1 into Anthropic
  tool definitions via the SDK's `betaZodTool` + `toolRunner` (the SDK runs the
  tool-use loop). Agent identity/permissions ride in `ctx.userId`.
- **Keyless fallback**: without `ANTHROPIC_API_KEY`, `run.ts` falls back to a
  small parser that handles the sentence → question → event-page flow.

### how proactivity works (notifications module)

Every service calls `emit()` → one row in the append-only `ActivityLog` +
trigger evaluation in `lib/notify.ts`. Triggers produce **intents**; adapters
deliver them. v1 has one adapter (the agent speaking in the event group chat).
Push or SMS later = one new adapter function — the triggers, services, and log
don't change. Scheduled proactivity (reminders, reveals) is `services.tick()`
behind `/api/cron`.

The `ActivityLog` is also the agent's memory: "based on your last 3 events…"
is a generic query (`get_my_activity` tool), not a bespoke join.

### adding a feature end-to-end (the ≤3-file rule)

Example: "charms" (send someone a charm after the reveal).

1. `prisma/schema.prisma` — add the model, `npm run db:push`
2. `lib/services.ts` — `sendCharm()` + `emit({verb: "charm.sent", …})`
   (a notification for it = a few lines in `notify.ts`'s trigger table)
3. expose it:
   - agent: one entry in `lib/agent/tools.ts`
   - UI: one server action in `app/actions.ts` + a button in a component

The only flow that took more than 3 files to build the *first* time is
check-in → One Shot → Reveal (door token lib, camera component, scheduler) —
it spans capture/storage/schedule by nature. Changing it now is 1–2 files.

### design system

Grounded in ui-ux-pro-max search results (Bold Typography "Mobile Poster"
style; Social-Media/Local-Events color rows; "Inter-Tight Poster" type pairing):

- **inks**: paper `#FAFAFA`, ink `#0A0A0A`, vermilion `#FF3D00`; style-pack
  pairs: riso `#E11D48`+`#2563EB`, gig flyer `#0A0A0A`+`#FF3D00`,
  70s program `#EA580C`+`#881337`
- **type**: Inter 600–800 (display/UI, tight tracking), JetBrains Mono
  (№ cards, counters — tabular numerals), Playfair Display italic (the one joke)
- **motion**: `motion/react` springs `{stiffness: 300, damping: 20}`, one
  signature moment per screen (№ card stamp · scratch-off · shutter flash ·
  develop-in), `prefers-reduced-motion` respected everywhere
- **law**: static > animated · type > photos · 2–3 inks + grain · lowercase ·
  humor in the words · no guilt, no leaderboards

## honest notes / next steps

- **Shots live in SQLite as jpeg data-urls** — zero-config for the MVP; swap to
  blob storage behind `saveShot()` when real photos arrive.
- **Real SMS/iMessage** is a channel adapter away (`notify.ts`), pending A2P
  registration; the in-app chat is the v1 channel by design.
- **PWA**: manifest ships; add a service worker for offline/installability
  polish. Native wrapper later = Expo shell over the same routes.
- **21st.dev Magic MCP** timed out during the build; components were
  hand-assembled directly on the design tokens instead.
