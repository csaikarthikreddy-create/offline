# OFFLINE — YC Application (working draft)

How to use this: answers marked **📝 DRAFT** are written for you to tighten in your
own voice. Answers marked **⚠️ INPUT** need a real fact only a founder knows
(numbers, dates, location, legal). Keep YC's house style: concrete, plain, short,
no buzzwords unless you can back them.

Founders: **Asli** (GTM — ex-Salesforce, Agentforce GTM) · **Sai** (consumer/ops —
serial founder, built & scaled restaurants) · **Tina** (eng — ex-lead engineer at a
unicorn, built the product end to end).

---

## Founders / team

**Who writes code, or does other technical work? Was any of it done by a non-founder?**
📝 DRAFT — *All* technical work is done by the founders. Tina leads engineering and
has built OFFLINE end to end — the agent layer, the invite/poster system, the RSVP
and check-in flow, the photo reveal, and the data model. No non-founder has written
any code or done any technical work on the product.
> ⚠️ Confirm this is literally true (no contractors/freelancers). If anyone else
> touched it, name them and what they did — YC checks.

**Are you looking for a cofounder?**
No. We're a complete team of three with GTM, consumer/ops, and engineering covered.

---

## Company

**Company name:** OFFLINE

**Describe what your company does in 50 characters or less** (pick one, all ≤50):
- `AI agent that turns one text into a real event` (46)
- `AI agent that plans your real-life social life` (46)
- `Agentic social app that gets you off your phone` (48)

**Company URL, if any:** ⚠️ INPUT — your landing/marketing URL if you have one, else leave blank.

**Link to the product:** ⚠️ INPUT — the live Railway URL (the deployed app).

**Login credentials for the link:** Any seeded demo account signs in with a phone
number; the one-time code prints on screen (no SMS needed).
- e.g. phone `15550000001` (user "maya") — or any of `15550000001`–`15550000008`.
> ⚠️ Confirm these seeded accounts exist on the prod DB (run
> `railway run node scripts/seed-demo-world.mjs` first). Give them one that lands on
> a populated feed with real faces.

**What is your company going to make? (product description)**
📝 DRAFT — OFFLINE is an agentic social platform for real-life events. You text it one
sentence — *"rooftop thing Friday"* — and its AI agent turns it into a real, designed
event in seconds: an invite/poster matched to your taste, a shareable RSVP link, and
everything needed to make the night happen — no forms, no admin. Guests RSVP from a
link with zero install. On the night, everyone checks in and phones go down; each
person takes exactly one photo that stays hidden until it's over. Afterward the night
"develops" into a shared album, and the people you actually met become part of your
network. Every event is an episode, your people become the cast, and your social life
builds into a season. Events are how we grow; the compounding asset underneath is a
**verified-intent relationship graph** — who actually shows up, and who you actually
connect with. Every feature is exposed as an agent-callable tool, so the agent isn't a
bolted-on chatbot — it's the primary interface, and it will proactively suggest and
plan over time.

**Where do you live now, and where would the company be based after YC?**
⚠️ INPUT — e.g. "Pittsburgh, PA (we're at CMU). After YC we'd relocate to San
Francisco / the Bay Area." (State the truth.)

**Explain your decision regarding location.**
📝 DRAFT — ⚠️ INPUT the specifics. Suggested spine: we're currently in Pittsburgh
because of CMU, but we'll base in SF after YC to be close to the network, talent, and
investors, and because our early users skew toward dense, high-social-density cities.

---

## Progress

**How far along are you?**
📝 DRAFT — We've built the full product end to end and it's live in production. A host
can go from one text to a shared, designed invite to a checked-in night to a developed
photo album — the entire loop works today, not mockups. ⚠️ INPUT one real traction
line: *"N people have created M events,"* or *"live with our first X users / a waitlist
of Y."* Use the strongest true number you have.

**How long have each of you been working on this? How much full-time?**
⚠️ INPUT — per founder: start date + full-time vs part-time. (e.g. "All three since
[month]; Tina full-time, Asli and Sai [X].") Convert to absolute dates.

**What tech stack are you using? Include AI models and AI coding tools.**
📝 DRAFT (verified against the codebase):
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4,
  `motion`/Framer Motion. Mobile-first, PWA-style responsive web — zero install for
  guests, fast iteration on agent flows without app-store releases. Straight upgrade
  path to a native (Expo/React Native) shell later for push/contacts.
- **Backend:** Next.js server actions + API routes (Node).
- **Database:** Prisma ORM on SQLite for v1 (single-file, trivial to run anywhere);
  clean upgrade path to Postgres. An append-only ActivityLog event stream is the
  substrate the agent and future notifications both read.
- **Agent layer:** a typed tool registry — every feature is a Zod-schema'd,
  self-documenting tool, so tool defs double as docs and adding a feature is adding a
  tool. Brain: **Anthropic Claude** (default `claude-opus-4-8`) via the SDK's tool-use
  loop; **Google Gemini** function-calling as a fallback path over the same registry;
  a deterministic keyless fallback so demos work with no API key.
- **Other AI:** Gemini (flash-lite) for design-spec extraction from a host's sentence;
  Pollinations.ai (free, keyless) for image generation. Posters are 34 code-drawn
  SVG/CSS templates — zero runtime image-gen cost at scale.
- **Infra:** Docker, deployed on Railway.
- **AI coding tools:** Claude Code (Anthropic) as our primary coding agent.

**Are people using your product?** ⚠️ INPUT — Yes / No (be honest; "yes, N users" is best).

**Do you have revenue?** No — pre-monetization by choice while we grow. (See business model.)

**Same idea as a previous batch / pivot?** ⚠️ INPUT — likely "first time applying / N/A."

**Incubator / accelerator participation?** ⚠️ INPUT — likely "None."

---

## Idea

**Why did you pick this idea? Domain expertise? How do you know people need it?**
📝 DRAFT — Between us we have the exact expertise this needs: Sai built and scaled
restaurants from the ground up — years of getting real people into a room and knowing
precisely where the friction is. Asli was on the GTM team for Salesforce Agentforce
from incubation to launch — she's seen how agentic products actually get built and
adopted. Tina was a lead engineer at a unicorn and has built the whole product end to
end. We picked this because every platform today is engineered to keep you *on* it,
while planning anything real still means ten texts, a form, and a dead group chat. We
know people need it because ⚠️ INPUT your real demand signal — early users creating
real events, a waitlist, how often you personally get asked to "just plan it," etc.

**Who are your competitors? What do you understand that they don't?**
📝 DRAFT — Partiful, Luma, Posh, Evite, and the default stack of a group chat + a form
+ a camera roll. Those are RSVP/logistics tools — forms with a nicer skin, most of them
optimized to keep you in a feed. Three things we understand that they don't:
1. **The invite should be an agent, not a form** — one that knows your taste and your
   people and removes the planning entirely.
2. **The event isn't the product — the graph is.** The durable asset is a
   verified-intent relationship graph built from who actually shows up and who you
   meet; events are the acquisition mechanism.
3. **This era's winning consumer-social product gets you OFF your phone** — the
   phones-down, one-photo, develops-after reveal. Incumbents can't copy this without
   cannibalizing the engagement model their business depends on.

**How will you make money? How much could you make?**
📝 DRAFT (sharpen with your real thinking) — Free to create and attend. Revenue paths,
not yet switched on:
1. **Transaction fee** on paid/ticketed nights (Partiful/Luma-style), but we own the
   agent + the graph.
2. **Host subscription / premium** — recurring "seasons," bigger events, custom
   branding, analytics.
3. **Longer term**, the relationship graph + verified real-world intent is a valuable
   commerce/discovery layer (venues, brands, local experiences reaching people by what
   they actually show up for).
Market: consumer social + events is large — Partiful, Luma, Eventbrite, and Meetup all
live here. If OFFLINE becomes the default way a generation plans its social life, the
graph is the compounding moat; near-term revenue realistically comes from host
subscriptions plus a fee on ticketed nights. *(Give a best-estimate $ range — YC
expects a number, not precision.)*

**Other ideas you considered?** ⚠️ INPUT — list any honestly; YC sometimes funds these.

---

## Equity

- **Formed any legal entity yet?** ⚠️ INPUT (Yes/No + where)
- **Taken any investment yet?** ⚠️ INPUT (Yes/No)
- **Currently fundraising?** ⚠️ INPUT (Yes/No)

---

## Curious

- **What convinced you to apply? Encouraged by someone? Been to YC events?** ⚠️ INPUT
- **How did you hear about YC?** ⚠️ INPUT
- **Batch preference:** ⚠️ INPUT — Fall 2026 (confirm).

---

## Pre-submit checklist
- [ ] Seed prod so the product link lands on a live, populated feed with real faces:
      `railway run node scripts/seed-demo-world.mjs`
- [ ] Set `VIBE_AI_BG=0` on Railway (fast posters, no missing titles) before anyone clicks the link.
- [ ] Re-tap a vibe on any old demo event so no stale AI-background poster (missing title) shows.
- [ ] Pick the one 50-char description; delete the other two.
- [ ] Replace every ⚠️ INPUT with a real answer; put your strongest true number in "how far along."
- [ ] Founder video (~60s) + demo video (≤3 min) uploaded.
