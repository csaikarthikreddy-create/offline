import { db } from "./db";
import { emit } from "./events";
import { verifyDoorToken } from "./door";
import { pickFinePrint, pickPack, STYLE_PACKS } from "./stylepacks";

/** Domain services — the single implementation of every feature.
 *  The human UI (server actions) and the agent (tool registry) are two
 *  callers of these same functions. Add a feature: one function here,
 *  one tool wrapper, one UI surface. */

// ---------- helpers ----------

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 32) || "party";

const CODE_WORDS = ["disco", "tigre", "lemon", "vinyl", "comet", "mango"];
const makeCode = () =>
  `${CODE_WORDS[Math.floor(Math.random() * CODE_WORDS.length)]}${Math.floor(
    10 + Math.random() * 89,
  )}`;

const rand = (n: number) => Math.random().toString(36).slice(2, 2 + n);

export const TAPS_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;

// ---------- events ----------

export interface CreateEventInput {
  title: string;
  startsAt: Date;
  address: string;
  capacity: number;
  byob?: boolean;
  stylePack?: string;
  vibe?: string;
  finePrint?: string;
}

export async function createEvent(hostId: string, input: CreateEventInput) {
  const title = input.title.trim().toLowerCase();
  if (!title) throw new Error("an event needs a name");
  if (!input.address.trim()) throw new Error("an event needs an address");
  if (!(input.startsAt instanceof Date) || isNaN(+input.startsAt))
    throw new Error("an event needs a real date/time");
  const capacity = Math.max(2, Math.min(500, Math.round(input.capacity || 20)));

  const pack =
    input.stylePack && input.stylePack in STYLE_PACKS
      ? input.stylePack
      : pickPack(title);

  const event = await db.event.create({
    data: {
      slug: `${slugify(title)}-${rand(4)}`,
      title,
      hostId,
      startsAt: input.startsAt,
      address: input.address.trim(),
      capacity,
      byob: !!input.byob,
      stylePack: pack,
      vibe: (input.vibe ?? "").toLowerCase(),
      finePrint: input.finePrint?.toLowerCase() ?? pickFinePrint(title),
      secretCode: makeCode(),
    },
  });

  // host is guest № 001 by definition
  await db.rsvp.create({
    data: { eventId: event.id, userId: hostId, status: "in", guestNumber: 1 },
  });

  await emit({
    actorId: hostId,
    verb: "event.created",
    objectType: "event",
    objectId: event.id,
    eventId: event.id,
    meta: { title, slug: event.slug },
  });

  return event;
}

export async function getEventBySlug(slug: string) {
  return db.event.findUnique({
    where: { slug },
    include: {
      host: true,
      rsvps: { include: { user: true }, orderBy: { guestNumber: "asc" } },
    },
  });
}

export async function updateEvent(
  hostId: string,
  slug: string,
  patch: Partial<Pick<CreateEventInput, "title" | "address" | "capacity" | "startsAt" | "vibe" | "finePrint" | "stylePack">>,
) {
  const event = await db.event.findUnique({ where: { slug } });
  if (!event) throw new Error("no such event");
  if (event.hostId !== hostId) throw new Error("only the host can edit");
  const updated = await db.event.update({
    where: { id: event.id },
    data: {
      ...(patch.title ? { title: patch.title.toLowerCase() } : {}),
      ...(patch.address ? { address: patch.address } : {}),
      ...(patch.capacity ? { capacity: patch.capacity } : {}),
      ...(patch.startsAt ? { startsAt: patch.startsAt } : {}),
      ...(patch.vibe !== undefined ? { vibe: patch.vibe.toLowerCase() } : {}),
      ...(patch.finePrint ? { finePrint: patch.finePrint.toLowerCase() } : {}),
      ...(patch.stylePack && patch.stylePack in STYLE_PACKS
        ? { stylePack: patch.stylePack }
        : {}),
    },
  });
  await emit({
    actorId: hostId,
    verb: "event.updated",
    objectType: "event",
    objectId: event.id,
    eventId: event.id,
  });
  return updated;
}

export async function myEvents(userId: string) {
  return db.event.findMany({
    where: { OR: [{ hostId: userId }, { rsvps: { some: { userId } } }] },
    orderBy: { startsAt: "desc" },
    include: { rsvps: true },
  });
}

// ---------- rsvp ----------

export type RsvpStatus = "in" | "manifesting" | "not_perceived";

export async function rsvp(eventSlug: string, userId: string, status: RsvpStatus) {
  const event = await db.event.findUnique({
    where: { slug: eventSlug },
    include: { rsvps: true },
  });
  if (!event) throw new Error("no such event");

  const existing = event.rsvps.find((r) => r.userId === userId);
  const user = await db.user.findUniqueOrThrow({ where: { id: userId } });

  if (existing) {
    const updated = await db.rsvp.update({
      where: { id: existing.id },
      data: { status },
    });
    await emit({
      actorId: userId,
      verb: "rsvp.updated",
      objectType: "rsvp",
      objectId: updated.id,
      eventId: event.id,
      meta: { status, name: user.name, guestNumber: updated.guestNumber },
    });
    return updated;
  }

  const inCount = event.rsvps.filter((r) => r.status === "in").length;
  if (status === "in" && inCount >= event.capacity)
    throw new Error("spots are gone — the counter hit zero");

  const guestNumber = event.rsvps.length + 1;
  const created = await db.rsvp.create({
    data: { eventId: event.id, userId, status, guestNumber },
  });
  await emit({
    actorId: userId,
    verb: "rsvp.created",
    objectType: "rsvp",
    objectId: created.id,
    eventId: event.id,
    meta: { status, name: user.name, guestNumber },
  });
  return created;
}

export async function scratch(eventSlug: string, userId: string) {
  const event = await db.event.findUnique({ where: { slug: eventSlug } });
  if (!event) throw new Error("no such event");
  const r = await db.rsvp.findUnique({
    where: { eventId_userId: { eventId: event.id, userId } },
  });
  if (!r) throw new Error("rsvp first, then scratch");
  if (!r.scratchedAt)
    await db.rsvp.update({ where: { id: r.id }, data: { scratchedAt: new Date() } });
  return event.address;
}

// ---------- group chat ----------

export async function sendMessage(
  eventSlug: string,
  userId: string | null,
  body: string,
  kind = "chat",
) {
  const event = await db.event.findUnique({ where: { slug: eventSlug } });
  if (!event) throw new Error("no such event");
  const clean = body.trim();
  if (!clean) throw new Error("empty message");
  return db.chatMessage.create({
    data: { eventId: event.id, userId, body: clean.slice(0, 500), kind },
  });
}

export async function sendDayOfReminder(eventSlug: string) {
  const event = await db.event.findUnique({ where: { slug: eventSlug } });
  if (!event) throw new Error("no such event");
  await db.chatMessage.create({
    data: {
      eventId: event.id,
      userId: null,
      body: "still in? tap yes.",
      kind: "reminder",
    },
  });
  await db.event.update({
    where: { id: event.id },
    data: { reminderSentAt: new Date() },
  });
  await emit({
    verb: "reminder.sent",
    objectType: "event",
    objectId: event.id,
    eventId: event.id,
  });
}

// ---------- check-in + one shot ----------

export async function checkIn(
  eventSlug: string,
  userId: string,
  proof: { token?: string; code?: string },
) {
  const event = await db.event.findUnique({ where: { slug: eventSlug } });
  if (!event) throw new Error("no such event");

  const tokenOk = proof.token && verifyDoorToken(event.id, proof.token);
  const codeOk =
    proof.code &&
    proof.code.trim().toLowerCase() === event.secretCode.toLowerCase();
  if (!tokenOk && !codeOk)
    throw new Error("that code didn't open the door — ask the host");

  // walk-ins welcome: an rsvp is created at the door if none exists
  let r = await db.rsvp.findUnique({
    where: { eventId_userId: { eventId: event.id, userId } },
  });
  if (!r) {
    const count = await db.rsvp.count({ where: { eventId: event.id } });
    r = await db.rsvp.create({
      data: {
        eventId: event.id,
        userId,
        status: "in",
        guestNumber: count + 1,
      },
    });
  }
  if (r.checkedInAt) return r; // idempotent

  const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
  const updated = await db.rsvp.update({
    where: { id: r.id },
    data: { checkedInAt: new Date(), checkinVia: tokenOk ? "qr" : "code" },
  });
  await emit({
    actorId: userId,
    verb: "guest.checked_in",
    objectType: "rsvp",
    objectId: r.id,
    eventId: event.id,
    meta: { name: user.name },
  });
  return updated;
}

export async function saveShot(eventSlug: string, userId: string, dataUrl: string) {
  const event = await db.event.findUnique({ where: { slug: eventSlug } });
  if (!event) throw new Error("no such event");
  const r = await db.rsvp.findUnique({
    where: { eventId_userId: { eventId: event.id, userId } },
  });
  if (!r?.checkedInAt) throw new Error("check in at the door first");
  if (r.shotData) throw new Error("you had one shot. you took it.");
  if (!dataUrl.startsWith("data:image/jpeg;base64,"))
    throw new Error("bad capture");
  if (dataUrl.length > 3_000_000) throw new Error("capture too large");

  const updated = await db.rsvp.update({
    where: { id: r.id },
    data: { shotData: dataUrl, shotAt: new Date() },
  });
  await emit({
    actorId: userId,
    verb: "shot.taken",
    objectType: "rsvp",
    objectId: r.id,
    eventId: event.id,
  });
  return updated;
}

// ---------- the reveal ----------

const morningAfter = (startsAt: Date) => {
  const m = new Date(startsAt);
  m.setDate(m.getDate() + 1);
  m.setHours(8, 0, 0, 0);
  return m;
};

export async function publishReveal(eventSlug: string, force = false) {
  const event = await db.event.findUnique({ where: { slug: eventSlug } });
  if (!event) throw new Error("no such event");
  if (event.revealedAt) return event;
  if (!force && Date.now() < +morningAfter(event.startsAt))
    throw new Error("the shots are still developing — reveal opens the morning after");
  const updated = await db.event.update({
    where: { id: event.id },
    data: { revealedAt: new Date() },
  });
  await emit({
    verb: "reveal.published",
    objectType: "event",
    objectId: event.id,
    eventId: event.id,
  });
  return updated;
}

/** Cron tick: send due day-of reminders, publish due reveals. */
export async function tick(now = new Date()) {
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(startOfDay);
  endOfDay.setDate(endOfDay.getDate() + 1);

  const dueReminders = await db.event.findMany({
    where: {
      reminderSentAt: null,
      startsAt: { gte: startOfDay, lt: endOfDay },
    },
  });
  for (const e of dueReminders) await sendDayOfReminder(e.slug);

  const unrevealed = await db.event.findMany({
    where: { revealedAt: null, startsAt: { lt: now } },
  });
  let revealed = 0;
  for (const e of unrevealed) {
    if (now >= morningAfter(e.startsAt)) {
      await publishReveal(e.slug);
      revealed++;
    }
  }
  return { reminders: dueReminders.length, reveals: revealed };
}

// ---------- taps + double-consent connect ----------

export type TapKind = "network" | "crush" | "bff";

export async function tap(
  eventSlug: string,
  fromId: string,
  toId: string,
  kind: TapKind,
) {
  const event = await db.event.findUnique({ where: { slug: eventSlug } });
  if (!event) throw new Error("no such event");
  if (!event.revealedAt) throw new Error("taps open with the reveal");
  if (Date.now() > +event.revealedAt + TAPS_WINDOW_MS)
    throw new Error("the taps window closed — 3 days, that was the deal");
  if (fromId === toId) throw new Error("you can't tap yourself. therapy maybe.");

  await db.tap.upsert({
    where: {
      eventId_fromId_toId_kind: { eventId: event.id, fromId, toId, kind },
    },
    update: {},
    create: { eventId: event.id, fromId, toId, kind },
  });
  await emit({
    actorId: fromId,
    verb: "tap.created",
    objectType: "tap",
    objectId: `${fromId}->${toId}`,
    eventId: event.id,
    meta: { kind },
  });

  // double-blind: only a mutual tap creates a Connection (consent pending)
  const reciprocal = await db.tap.findUnique({
    where: {
      eventId_fromId_toId_kind: {
        eventId: event.id,
        fromId: toId,
        toId: fromId,
        kind,
      },
    },
  });
  if (reciprocal) {
    const [aId, bId] = [fromId, toId].sort();
    await db.connection.upsert({
      where: { eventId_aId_bId_kind: { eventId: event.id, aId, bId, kind } },
      update: {},
      create: { eventId: event.id, aId, bId, kind },
    });
    await emit({
      verb: "connection.matched",
      objectType: "connection",
      objectId: `${aId}~${bId}`,
      eventId: event.id,
      meta: { kind },
    });
  }
}

/** The agent's private consent ask: nothing is shared without two yeses. */
export async function answerConsent(
  connectionId: string,
  userId: string,
  yes: boolean,
) {
  const c = await db.connection.findUnique({ where: { id: connectionId } });
  if (!c) throw new Error("no such match");
  if (userId !== c.aId && userId !== c.bId) throw new Error("not your match");

  const data = userId === c.aId ? { aConsent: yes } : { bConsent: yes };
  let updated = await db.connection.update({ where: { id: c.id }, data });

  if (updated.aConsent && updated.bConsent && !updated.connectedAt) {
    updated = await db.connection.update({
      where: { id: c.id },
      data: { connectedAt: new Date() },
    });
    await emit({
      verb: "connection.made",
      objectType: "connection",
      objectId: c.id,
      eventId: c.eventId,
      meta: { kind: c.kind },
    });
  }
  return updated;
}

/** Everything the reveal page needs for one viewer: shots, my taps,
 *  my matches (with consent state), and connected numbers. */
export async function revealFor(eventSlug: string, userId: string) {
  const event = await db.event.findUnique({
    where: { slug: eventSlug },
    include: { rsvps: { include: { user: true } } },
  });
  if (!event) throw new Error("no such event");
  if (!event.revealedAt) throw new Error("not developed yet");

  const shots = event.rsvps
    .filter((r) => r.shotData)
    .map((r) => ({
      userId: r.userId,
      name: r.user.name,
      guestNumber: r.guestNumber,
      shotData: r.shotData!,
      shotAt: r.shotAt,
    }));

  const myTaps = await db.tap.findMany({
    where: { eventId: event.id, fromId: userId },
  });

  const matches = await db.connection.findMany({
    where: { eventId: event.id, OR: [{ aId: userId }, { bId: userId }] },
  });

  const users = new Map(event.rsvps.map((r) => [r.userId, r.user]));
  return {
    event,
    shots,
    myTaps,
    tapsClose: new Date(+event.revealedAt + TAPS_WINDOW_MS),
    matches: matches.map((m) => {
      const otherId = m.aId === userId ? m.bId : m.aId;
      const other = users.get(otherId);
      const myConsent = m.aId === userId ? m.aConsent : m.bConsent;
      const theirConsent = m.aId === userId ? m.bConsent : m.aConsent;
      return {
        id: m.id,
        kind: m.kind,
        otherName: other?.name ?? "someone",
        // the whole product promise: the number appears ONLY after both yeses
        otherPhone: m.connectedAt ? other?.phone ?? null : null,
        myConsent,
        theirConsent,
        connectedAt: m.connectedAt,
      };
    }),
  };
}

/** Agent context helper: a user's recent activity across events. */
export async function recentActivity(userId: string, limit = 20) {
  return db.activityLog.findMany({
    where: { actorId: userId },
    orderBy: { at: "desc" },
    take: limit,
  });
}
