// seed-demo-world.mjs — a whole believable little world for demoing, in any
// environment including prod. Creates:
//   • 8 dummy member profiles (real usernames + phones you can OTP into) each
//     wearing a generated portrait as their face (the "one shot" avatar)
//   • one PAST, revealed night that mints those faces (a face only shows on a
//     revealed event — see userFace())
//   • 12 UPCOMING nights across a spread of templates (no AI backgrounds — the
//     instant code-drawn posters), hosted by the dummies, cross-RSVP'd so
//     spots look filled and a couple read as "needs one more".
//
//   node scripts/seed-demo-world.mjs             (local)
//   railway run node scripts/seed-demo-world.mjs (production)
//
// Rerunnable: upserts users by phone, and deletes+recreates every event whose
// slug starts with "dw-". Faces are fetched from Pollinations (free, keyless);
// if that's unreachable the seed still completes with a lettered fallback face.

import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

/* ---------------- dummy members ---------------- */
// name = the username (one word, unique). phone = fake but unique; OTP prints
// on screen in this app, so you can actually sign in as any of them to demo.
const MEMBERS = [
  { name: "maya", phone: "15550000001", seed: 11 },
  { name: "theo", phone: "15550000002", seed: 22 },
  { name: "priya", phone: "15550000003", seed: 33 },
  { name: "jules", phone: "15550000004", seed: 44 },
  { name: "devon", phone: "15550000005", seed: 55 },
  { name: "nina", phone: "15550000006", seed: 66 },
  { name: "sam", phone: "15550000007", seed: 77 },
  { name: "kira", phone: "15550000008", seed: 88 },
];

// faceless filler accounts — just RSVP fodder so big nights read as full.
// no portraits (keeps the Pollinations load to the 8 that matter).
const FILLERS = [
  "arjun", "bex", "cass", "diego", "elle", "finn", "gia", "hugo",
  "isla", "jonah", "leo", "mira", "omar", "remy", "soren", "tess",
  "uma", "wren",
].map((name, i) => ({ name, phone: `1555001${String(i).padStart(4, "0")}` }));

/* ---------------- upcoming nights ---------------- */
// each carries the exact design tokens of one vibe (copied from src/lib/vibes.ts)
// so it renders that template. daysOut/hour place it on the calendar; fill is
// how many of capacity are already taken (capacity-fill = spots left).
const NIGHTS = [
  { slug: "dw-disco-bday", title: "disco birthday", host: "maya", category: "birthdays", daysOut: 2, hour: 21, capacity: 30, fill: 18, address: "the annex, 4th & main", vibeWords: ["disco", "mirrorball", "cherry"], finePrint: "wear something that catches the light.", posterMode: "discoCup", accent: "#4A4237", accentB: "#B8933E", titleFont: "unbounded", textEffect: "pop" },
  { slug: "dw-sunrise-flow", title: "sunrise flow", host: "nina", category: "yoga", daysOut: 3, hour: 7, capacity: 15, fill: 9, address: "east meadow, prospect park", vibeWords: ["yoga", "sunrise", "calm"], finePrint: "bring a mat and a water.", posterMode: "coquette", accent: "#3A3A38", accentB: "#C9A24B", titleFont: "dela", textEffect: "pop" },
  { slug: "dw-doubles-courts", title: "doubles at the courts", host: "theo", category: "sports", daysOut: 1, hour: 18, capacity: 4, fill: 3, address: "schenley oval courts", vibeWords: ["tennis", "doubles", "golden hour"], finePrint: "bring a can of balls or an apology.", posterMode: "club", accent: "#EAB7C6", accentB: "#9BBE2C", titleFont: "rubikMono", textEffect: "pop" },
  { slug: "dw-poker-night", title: "poker night", host: "devon", category: "more", daysOut: 4, hour: 20, capacity: 8, fill: 5, address: "devon's place — text for the buzzer", vibeWords: ["poker", "cards", "high stakes"], finePrint: "buy-in is snacks. dealer's choice.", posterMode: "playingCard", accent: "#A32C21", accentB: "#F5F1E8", titleFont: "dela", textEffect: "pop" },
  { slug: "dw-brunch-club", title: "brunch club", host: "priya", category: "parties", daysOut: 6, hour: 11, capacity: 12, fill: 7, address: "the blue door cafe", vibeWords: ["brunch", "mimosas", "long table"], finePrint: "come hungry, leave slow.", posterMode: "brunchBlue", accent: "#2247B8", accentB: "#F4EFE3", titleFont: "dela", textEffect: "pop" },
  { slug: "dw-supper-club", title: "supper club", host: "jules", category: "parties", daysOut: 8, hour: 19, capacity: 10, fill: 6, address: "jules' kitchen", vibeWords: ["dinner", "supper", "table"], finePrint: "byo bottle. i'll do the mains.", posterMode: "receipt", accent: "#294D9B", accentB: "#E78AB8", titleFont: "shrikhand", textEffect: "pop" },
  { slug: "dw-intramural-finals", title: "intramural finals", host: "sam", category: "sports", daysOut: 5, hour: 17, capacity: 20, fill: 14, address: "the rec center, court 2", vibeWords: ["intramural", "finals", "varsity"], finePrint: "green vs pink. loser buys pizza.", posterMode: "varsity", accent: "#20402F", accentB: "#FF6DAE", titleFont: "dela", textEffect: "pop" },
  { slug: "dw-zine-workshop", title: "zine-making workshop", host: "kira", category: "workshops", daysOut: 7, hour: 14, capacity: 10, fill: 4, address: "the print room, 2nd floor", vibeWords: ["zine", "collage", "cut and paste"], finePrint: "leave with something you made.", posterMode: "magazine", accent: "#5A1E20", accentB: "#EFE7D6", titleFont: "dela", textEffect: "pop" },
  { slug: "dw-open-mic", title: "open mic night", host: "theo", category: "more", daysOut: 3, hour: 20, capacity: 40, fill: 22, address: "the back room @ lucky's", vibeWords: ["open mic", "show", "stage"], finePrint: "five minutes each. be kind, be loud.", posterMode: "ticket", accent: "#2F4D3A", accentB: "#B3402E", titleFont: "dela", textEffect: "pop" },
  { slug: "dw-pizza-movie", title: "pizza + a movie", host: "maya", category: "more", daysOut: 2, hour: 19, capacity: 12, fill: 8, address: "the common room", vibeWords: ["pizza", "movie", "friends"], finePrint: "vote for the movie in the chat.", posterMode: "pizzaSketch", accent: "#211D17", accentB: "#C24438", titleFont: "dela", textEffect: "pop" },
  { slug: "dw-after-hours", title: "after hours", host: "devon", category: "parties", daysOut: 1, hour: 23, capacity: 60, fill: 41, address: "ask for the address", vibeWords: ["late night", "nightlife", "afters"], finePrint: "phones down. it's giving main event.", posterMode: "gradient", accent: "#FF3D81", accentB: "#7B3DE0", titleFont: "unbounded", textEffect: "glow" },
  { slug: "dw-gallery-opening", title: "gallery opening", host: "priya", category: "workshops", daysOut: 9, hour: 18, capacity: 50, fill: 19, address: "the annex gallery, floor 1", vibeWords: ["gallery", "opening", "quiet"], finePrint: "wine, walls, and someone's whole heart.", posterMode: "editorial", accent: "#C0392B", accentB: "#2E5AAC", titleFont: "unbounded", textEffect: "pop" },
];

const FACE_EVENT = {
  slug: "dw-founders-night",
  title: "founders' night",
  host: "maya",
};

/* build a full DesignSpec JSON for a night (accent/accentB override paletteId) */
function designSpec(n) {
  return JSON.stringify({
    eventType: n.category,
    mood: "bright",
    formality: "casual",
    colorDirection: "",
    paletteId: "riso",
    layout: "auto",
    vibeWords: n.vibeWords,
    paperTint: "paper",
    titleFont: n.titleFont,
    textEffect: n.textEffect,
    flair: "none",
    posterMode: n.posterMode,
    accent: n.accent,
    accentB: n.accentB,
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function letteredFace(name, seed) {
  const hues = ["#FF2D92", "#7C3AED", "#0EA5E9", "#FF6B35", "#00A95C", "#F43F5E", "#2247B8", "#B8933E"];
  const c = hues[seed % hues.length];
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='512' height='512'><rect width='512' height='512' fill='${c}'/><text x='256' y='330' font-family='Arial Black,sans-serif' font-size='260' fill='#FAFAFA' text-anchor='middle'>${name[0].toUpperCase()}</text></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

/* a generated portrait as a data-url, so no media volume is needed and it
 * works identically on prod. Pollinations rate-limits bursts (429), so we
 * retry with backoff; a lettered SVG is the last resort. */
async function portrait(name, seed) {
  const prompt =
    "candid 35mm film photograph, close-up portrait of one young adult smiling at a house party, natural warm light, grainy, bokeh";
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(
    prompt,
  )}?width=512&height=512&seed=${seed}&nologo=true`;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(60000) });
      if (res.status === 429) throw new Error("429");
      if (!res.ok) throw new Error(`pollinations ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 1000) throw new Error("suspiciously tiny image");
      console.log(`  ✶ face for @${name} (${Math.round(buf.length / 1024)}kb)`);
      return `data:image/jpeg;base64,${buf.toString("base64")}`;
    } catch (e) {
      if (attempt === 4) {
        console.warn(`  … portrait failed for @${name} (${e.message}); lettered fallback`);
        return letteredFace(name, seed);
      }
      const wait = 6000 * attempt; // 6s, 12s, 18s backoff
      console.warn(`  … @${name} ${e.message}; retry ${attempt}/3 in ${wait / 1000}s`);
      await sleep(wait);
    }
  }
}

async function wipeEvent(slug) {
  const old = await db.event.findUnique({ where: { slug } });
  if (!old) return;
  await db.chatMessage.deleteMany({ where: { eventId: old.id } });
  await db.rsvp.deleteMany({ where: { eventId: old.id } });
  await db.activityLog.deleteMany({ where: { eventId: old.id } }).catch(() => {});
  await db.event.delete({ where: { id: old.id } });
}

async function main() {
  // 1) members — upsert by phone so reruns don't duplicate
  console.log("seeding members…");
  const users = {};
  for (const m of [...MEMBERS, ...FILLERS]) {
    // reuse by phone if it exists; else create, dodging any name already taken
    let u = await db.user.findUnique({ where: { phone: m.phone } });
    if (!u) {
      let name = m.name;
      for (let i = 0; i < 6; i++) {
        const clash = await db.user.findUnique({ where: { name } });
        if (!clash) break;
        name = `${m.name}${Math.floor(10 + Math.random() * 89)}`;
      }
      u = await db.user.create({ data: { phone: m.phone, name, crushOpen: true } });
    }
    users[m.name] = u;
  }

  // 2) the past, revealed night that mints their faces
  await wipeEvent(FACE_EVENT.slug);
  const past = new Date(Date.now() - 10 * 864e5);
  const faceEvent = await db.event.create({
    data: {
      slug: FACE_EVENT.slug,
      title: FACE_EVENT.title,
      hostId: users[FACE_EVENT.host].id,
      startsAt: past,
      revealedAt: new Date(Date.now() - 9 * 864e5),
      address: "the annex",
      capacity: MEMBERS.length,
      stylePack: "riso",
      vibe: "the first one",
      finePrint: "where the faces come from.",
      secretCode: "founders",
      visibility: "unlisted",
      byob: false,
      category: "parties",
      designSpec: designSpec({ category: "parties", vibeWords: ["disco"], posterMode: "discoCup", accent: "#4A4237", accentB: "#B8933E", titleFont: "unbounded", textEffect: "pop" }),
    },
  });

  console.log("minting faces (via pollinations)…");
  let gn = 0;
  for (const m of MEMBERS) {
    gn += 1;
    const selfie = await portrait(m.name, m.seed);
    const r = await db.rsvp.create({
      data: {
        eventId: faceEvent.id,
        userId: users[m.name].id,
        status: "in",
        guestNumber: gn,
        knockedAt: past,
        checkedInAt: past,
        checkinVia: "host",
        shotAt: past,
        selfieData: selfie,
        shotData: selfie,
        shotNote: "night one.",
      },
    });
    await db.user.update({
      where: { id: users[m.name].id },
      data: { avatarRsvpId: r.id, avatarPinned: true },
    });
    await sleep(4000); // space calls out — pollinations 429s on bursts
  }

  // 3) the upcoming nights
  console.log("seeding upcoming nights…");
  const names = [...MEMBERS.map((m) => m.name), ...FILLERS.map((f) => f.name)];
  for (const n of NIGHTS) {
    await wipeEvent(n.slug);
    const startsAt = new Date();
    startsAt.setDate(startsAt.getDate() + n.daysOut);
    startsAt.setHours(n.hour, 0, 0, 0);
    const ev = await db.event.create({
      data: {
        slug: n.slug,
        title: n.title,
        hostId: users[n.host].id,
        startsAt,
        address: n.address,
        capacity: n.capacity,
        stylePack: "riso",
        vibe: n.vibeWords.join(", "),
        finePrint: n.finePrint,
        secretCode: `${n.slug.slice(3, 7)}${Math.floor(10 + Math.random() * 89)}`,
        visibility: "open",
        category: n.category,
        byob: n.category === "parties",
        designSpec: designSpec(n),
      },
    });

    // fill spots with members other than the host, capped by fill + capacity
    let g = 0;
    const guests = names.filter((nm) => nm !== n.host);
    for (const nm of guests) {
      if (g >= Math.min(n.fill, n.capacity, guests.length)) break;
      g += 1;
      await db.rsvp.create({
        data: { eventId: ev.id, userId: users[nm].id, status: "in", guestNumber: g },
      });
    }
    const left = n.capacity - g;
    if (left > 0 && left <= 3) {
      await db.chatMessage.create({
        data: { eventId: ev.id, userId: null, kind: "chat", body: `${left} spot${left === 1 ? "" : "s"} left ✶ first yes gets it.` },
      });
    }
    console.log(`  ✶ /e/${n.slug} — @${n.host}, ${g}/${n.capacity} in [${n.posterMode}]`);
  }

  console.log(`\n✓ done — ${MEMBERS.length} members, ${NIGHTS.length} upcoming nights.`);
  console.log("  sign in as any dummy with their phone (OTP prints on screen):");
  console.log("  " + MEMBERS.map((m) => `${m.name}=${m.phone}`).join("  "));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
