// seed-timeline.mjs — demo events pinned to TODAY and TOMORROW so every
// timeline-dependent feature is testable: live host console (started event),
// open check-in window, pre-event ticket, full house → waitlist, agent
// reminder chip. Rerunnable: deletes + recreates its own slugs (…-tl).
//
//   node scripts/seed-timeline.mjs
//
// hosts: "tina" hosts the live one tonight, "tinasibb" hosts tomorrow's
// rooftop — so both logins get a host view. the rest are seed-user hosts
// so those pages read as guest.

import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

const CODE_WORDS = ["disco", "tigre", "lemon", "vinyl", "comet", "mango"];
const makeCode = () =>
  `${CODE_WORDS[Math.floor(Math.random() * CODE_WORDS.length)]}${Math.floor(10 + Math.random() * 89)}`;

const spec = (over) =>
  JSON.stringify({
    eventType: "party",
    mood: "warm",
    formality: "casual",
    colorDirection: "riso rose+blue",
    paletteId: "riso",
    layout: "auto",
    vibeWords: [],
    ...over,
  });

const now = new Date();
const at = (base, h, m = 0) => {
  const d = new Date(base);
  d.setHours(h, m, 0, 0);
  return d;
};
const tomorrow = new Date(now);
tomorrow.setDate(now.getDate() + 1);

async function main() {
  const tina = await db.user.findUnique({ where: { name: "tina" } });
  const tinasibb = await db.user.findUnique({ where: { name: "tinasibb" } });
  if (!tina || !tinasibb) throw new Error("expected users 'tina' and 'tinasibb' in the db");
  const seedUsers = await db.user.findMany({
    where: { id: { startsWith: "seed-user-" } },
    orderBy: { id: "asc" },
    take: 40,
  });
  const guest = (i) => seedUsers[i % seedUsers.length];

  const EVENTS = [
    {
      slug: "listening-party-tl",
      title: "living room listening party",
      hostId: tina.id,
      startsAt: new Date(now.getTime() - 2 * 60 * 60 * 1000), // live NOW
      address: "5610 walnut st apt 3, shadyside",
      capacity: 12,
      vibe: "vinyl, lamplight, slow sunday",
      finePrint: "the record player is older than you. respect it.",
      about: "shoes off. bring one record you'd defend in court.",
      byob: true,
      stylePack: "program70s",
      designSpec: spec({ eventType: "listening party", mood: "cozy", paletteId: "mustard", paperTint: "butter", titleFont: "shrikhand", flair: "halftone", accent: "#D97706", accentB: "#4338CA" }),
      guests: [
        { i: 0, status: "in", checkedIn: true },
        { i: 1, status: "in", checkedIn: true },
        { i: 2, status: "in", checkedIn: true },
        { i: 3, status: "in", checkedIn: true },
        { i: 4, status: "in", checkedIn: true },
        { i: 5, status: "in" },
        { i: 6, status: "in" },
        { i: 7, status: "manifesting" },
      ],
      chat: [
        { i: 0, body: "side A of this rudimental record is unreal" },
        { i: 2, body: "omw, picking up ice" },
        { agent: true, body: "doors are open ✶ 5 of 7 yeses are through the door." },
        { i: 4, body: "who parked the vespa on the lawn" },
      ],
    },
    {
      slug: "courtyard-film-night-tl",
      title: "courtyard film night",
      hostId: guest(20).id,
      startsAt: new Date(now.getTime() + 45 * 60 * 1000), // check-in window OPEN
      address: "the courtyard, 233 s highland ave",
      capacity: 20,
      vibe: "projector, blankets, popcorn",
      finePrint: "the movie is a surprise. it is not shrek. (it might be shrek.)",
      about: "we start when it's dark enough. blankets > chairs.",
      byob: false,
      stylePack: "riso",
      designSpec: spec({ eventType: "film night", mood: "electric", paletteId: "grape", paperTint: "lilac", titleFont: "bungeeShade", flair: "rays", accent: "#7C3AED", accentB: "#E8B90B" }),
      guests: [
        { i: 8, status: "in" },
        { i: 9, status: "in" },
        { i: 10, status: "in" },
        { i: 11, status: "manifesting" },
        { i: 12, status: "in" },
        { i: 13, status: "manifesting" },
      ],
      chat: [
        { i: 9, body: "calling it now: shrek" },
        { agent: true, kind: "reminder", body: "tonight's the night ✶ still in?" },
        { i: 12, body: "bringing the big speaker" },
      ],
    },
    {
      slug: "monday-brunch-club-tl",
      title: "monday brunch club",
      hostId: guest(25).id,
      startsAt: at(tomorrow, 11, 30),
      address: "café moulin back patio, ellsworth ave",
      capacity: 10,
      vibe: "croissants, gossip, iced coffee",
      finePrint: "we do not discuss email before noon.",
      about: null,
      byob: false,
      stylePack: "riso",
      designSpec: spec({ eventType: "brunch", mood: "warm", paletteId: "citrus", paperTint: "peach", titleFont: "titan", flair: "scallop", accent: "#EA580C", accentB: "#0EA5E9" }),
      guests: [
        { i: 14, status: "in" },
        { i: 15, status: "in" },
        { i: 16, status: "manifesting" },
      ],
      chat: [{ i: 14, body: "i'm ordering the dutch baby, don't fight me" }],
    },
    {
      slug: "golden-hour-rooftop-tl",
      title: "golden hour rooftop",
      hostId: tinasibb.id,
      startsAt: at(tomorrow, 19, 0),
      address: "rooftop, 100 43rd st, lawrenceville",
      capacity: 25,
      vibe: "sunset, polaroids, spritzes",
      finePrint: "the sunset is scheduled. clouds have been asked to leave.",
      about: "take the freight elevator. someone will be posted at the door.",
      byob: true,
      stylePack: "gigflyer",
      designSpec: spec({ eventType: "rooftop", mood: "golden", paletteId: "sunset", paperTint: "blush", titleFont: "unbounded", flair: "rays", accent: "#FF6B35", accentB: "#C81D77" }),
      guests: [
        { i: 17, status: "in" },
        { i: 18, status: "in" },
        { i: 19, status: "in" },
        { i: 21, status: "manifesting" },
        { i: 22, status: "in" },
        { i: 23, status: "manifesting" },
        { i: 24, status: "in" },
      ],
      chat: [
        { i: 18, body: "is there a dress code or can i come as a divorced dad" },
        { agent: true, body: "18 spots left ✶ tell the ones who are always late." },
      ],
    },
    {
      slug: "basement-karaoke-tl",
      title: "basement karaoke",
      hostId: guest(30).id,
      startsAt: at(tomorrow, 21, 0),
      address: "the basement, 4614 henry st, oakland",
      capacity: 8, // FULL — tests the waitlist path
      vibe: "neon, abba, no shame",
      finePrint: "what happens in the basement stays flat and off-key.",
      about: "queue rule: one banger, one ballad. no bohemian rhapsody before 11.",
      byob: true,
      stylePack: "gigflyer",
      designSpec: spec({ eventType: "karaoke", mood: "chaotic", formality: "chaotic", paletteId: "neon", paperTint: "sky", titleFont: "glitch", flair: "checker", accent: "#FF2D92", accentB: "#7C3AED" }),
      guests: Array.from({ length: 8 }, (_, k) => ({ i: 26 + k, status: "in" })),
      chat: [{ i: 27, body: "i have been rehearsing. this is a threat." }],
    },
    {
      slug: "afters-vinyl-only-tl",
      title: "afters: vinyl only",
      hostId: tina.id, // private + tina hosts → she gets the invite manager
      visibility: "private", // tests key + personal-invite flows — see output
      invites: ["for tinasibb", "for gus"],
      startsAt: at(tomorrow, 23, 0),
      address: "ask the karaoke host",
      capacity: 15,
      vibe: "low lights, deep cuts",
      finePrint: "if you request a song from your phone you will be handed a broom.",
      about: null,
      byob: true,
      stylePack: "program70s",
      designSpec: spec({ eventType: "afters", mood: "late", paletteId: "noir", paperTint: "paper", titleFont: "rubikMono", flair: "none", accent: "#0A0A0A", accentB: "#FF2D92" }),
      guests: [
        { i: 36, status: "in" },
        { i: 37, status: "manifesting" },
      ],
      chat: [],
    },
  ];

  for (const e of EVENTS) {
    // rerunnable: clear this slug's previous run
    const old = await db.event.findUnique({ where: { slug: e.slug } });
    if (old) {
      await db.inviteRedemption.deleteMany({ where: { invite: { eventId: old.id } } });
      await db.invite.deleteMany({ where: { eventId: old.id } });
      await db.chatMessage.deleteMany({ where: { eventId: old.id } });
      await db.rsvp.deleteMany({ where: { eventId: old.id } });
      await db.tap.deleteMany({ where: { eventId: old.id } });
      await db.connection.deleteMany({ where: { eventId: old.id } });
      await db.activityLog.deleteMany({ where: { eventId: old.id } });
      await db.event.delete({ where: { id: old.id } });
    }

    const event = await db.event.create({
      data: {
        slug: e.slug,
        title: e.title,
        hostId: e.hostId,
        startsAt: e.startsAt,
        address: e.address,
        capacity: e.capacity,
        stylePack: e.stylePack,
        vibe: e.vibe,
        finePrint: e.finePrint,
        about: e.about,
        secretCode: makeCode(),
        visibility: e.visibility ?? "open",
        inviteKey: Math.random().toString(36).slice(2, 14),
        byob: e.byob,
        designSpec: e.designSpec,
      },
    });
    await db.activityLog.create({
      data: {
        actorId: e.hostId, verb: "event.created", objectType: "event",
        objectId: event.id, eventId: event.id,
        meta: JSON.stringify({ title: e.title, slug: e.slug }),
      },
    });

    let n = 0;
    for (const g of e.guests) {
      const u = guest(g.i);
      if (u.id === e.hostId) continue; // host is the house, never a guest
      n += 1;
      const rsvp = await db.rsvp.create({
        data: {
          eventId: event.id,
          userId: u.id,
          status: g.status,
          guestNumber: n,
          ...(g.checkedIn
            ? {
                checkedInAt: new Date(e.startsAt.getTime() + n * 7 * 60 * 1000),
                checkinVia: n % 2 ? "qr" : "code",
              }
            : {}),
        },
      });
      await db.activityLog.create({
        data: {
          actorId: u.id, verb: "rsvp.created", objectType: "rsvp",
          objectId: rsvp.id, eventId: event.id,
          meta: JSON.stringify({ status: g.status, name: u.name, guestNumber: n }),
        },
      });
    }

    for (const [k, m] of e.chat.entries()) {
      await db.chatMessage.create({
        data: {
          eventId: event.id,
          userId: m.agent ? null : guest(m.i).id,
          body: m.body,
          kind: m.kind ?? "chat",
          createdAt: new Date(now.getTime() - (e.chat.length - k) * 9 * 60 * 1000),
        },
      });
    }

    const inviteLinks = [];
    for (const label of e.invites ?? []) {
      const inv = await db.invite.create({
        data: {
          token: Math.random().toString(36).slice(2, 14),
          eventId: event.id,
          label,
        },
      });
      inviteLinks.push(`    "${label}" → /e/${e.slug}?i=${inv.token}`);
    }

    const when = e.startsAt.toLocaleString("en-US", { weekday: "short", hour: "numeric", minute: "2-digit" });
    const key = e.visibility === "private" ? ` [private — group link: /e/${e.slug}?k=${event.inviteKey}]` : "";
    console.log(`✶ /e/${e.slug} — "${e.title}" (${when}, ${e.guests.length} rsvps)${key}`);
    for (const l of inviteLinks) console.log(l);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
