// seed-demo-ask.mjs — one "needs one more" demo event pinned to TODAY so
// the derived-ask treatment is visible in any environment, including prod:
// small capacity + starting soon → discover shows the pink "needs N more"
// chip. No special config — this is an ordinary event in the ask state.
//
//   node scripts/seed-demo-ask.mjs          (local)
//   railway run node scripts/seed-demo-ask.mjs   (production)
//
// Rerunnable: deletes + recreates its own slug. Uses whichever users exist —
// the first user hosts, the next two fill spots so exactly one stays open.

import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

const SLUG = "doubles-at-the-courts-demo";

async function main() {
  const users = await db.user.findMany({
    orderBy: { createdAt: "asc" },
    take: 3,
  });
  if (users.length === 0) throw new Error("no users in the db — sign up once first");
  const [host, ...guests] = users;

  const old = await db.event.findUnique({ where: { slug: SLUG } });
  if (old) {
    await db.chatMessage.deleteMany({ where: { eventId: old.id } });
    await db.rsvp.deleteMany({ where: { eventId: old.id } });
    await db.activityLog.deleteMany({ where: { eventId: old.id } });
    await db.event.delete({ where: { id: old.id } });
  }

  const startsAt = new Date(Date.now() + 3 * 60 * 60 * 1000); // today, 3h out
  // exactly one spot stays open, whoever's around to fill the others
  const capacity = guests.length + 1;

  const event = await db.event.create({
    data: {
      slug: SLUG,
      title: "doubles at the courts",
      hostId: host.id,
      startsAt,
      address: "schenley oval courts, oakland",
      capacity,
      stylePack: "gigflyer",
      vibe: "🎾 doubles, golden hour",
      finePrint: "bring a can of balls or an apology.",
      about: "casual doubles ✶ all levels. we swap partners every set.",
      secretCode: `ace${Math.floor(10 + Math.random() * 89)}`,
      visibility: "open",
      inviteKey: Math.random().toString(36).slice(2, 14),
      byob: false,
      designSpec: JSON.stringify({
        eventType: "pickup tennis",
        mood: "bright",
        formality: "casual",
        colorDirection: "court green + ball yellow",
        paletteId: "citrus",
        layout: "auto",
        vibeWords: ["doubles", "golden hour"],
      }),
    },
  });

  let n = 0;
  for (const g of guests) {
    n += 1;
    await db.rsvp.create({
      data: { eventId: event.id, userId: g.id, status: "in", guestNumber: n },
    });
  }

  await db.chatMessage.create({
    data: {
      eventId: event.id,
      userId: null,
      kind: "chat",
      body: `${capacity - n} spot${capacity - n === 1 ? "" : "s"} open ✶ first yes gets it.`,
    },
  });

  console.log(
    `✶ seeded /e/${SLUG} — host @${host.name}, ${n}/${capacity} in, needs ${capacity - n} more`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
