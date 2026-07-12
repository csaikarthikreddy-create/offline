import { db } from "./db";
import { emit } from "./events";
import { verifyDoorToken, KNOCK_TTL_MS } from "./door";
import { pickFinePrint, pickPack, STYLE_PACKS } from "./stylepacks";
import { needsRemint, uniqueFromHint, stemFromLegacy } from "./usernames";
import {
  extractDesignSpec,
  parseDesignSpec,
  PALETTES,
  type PaletteId,
} from "./design-spec";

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
  /** the host's raw sentence — the design-spec extractor reads this */
  sourceText?: string;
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

  // free text → design tokens (gemini extraction, or keyword fallback)
  const spec = await extractDesignSpec(
    input.sourceText?.trim() ||
      [title, input.vibe, input.byob ? "byob" : ""].filter(Boolean).join(", "),
  );
  const vibe =
    (input.vibe ?? "").toLowerCase() ||
    spec.vibeWords.slice(0, 3).join(", ").toLowerCase();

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
      vibe,
      finePrint: input.finePrint?.toLowerCase() ?? pickFinePrint(title),
      secretCode: makeCode(),
      designSpec: JSON.stringify(spec),
    },
  });

  // the host is the house, not a guest — they take no spot on the list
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

/** Host picks one of the 10 palette variants for their invite. */
export async function setEventPalette(
  hostId: string,
  slug: string,
  paletteId: string,
) {
  const event = await db.event.findUnique({ where: { slug } });
  if (!event) throw new Error("no such event");
  if (event.hostId !== hostId) throw new Error("only the host restyles the invite");
  if (!(paletteId in PALETTES)) throw new Error("unknown palette");

  const spec = parseDesignSpec(event.designSpec) ?? {
    eventType: "party",
    mood: "warm",
    formality: "casual" as const,
    colorDirection: "",
    paletteId: "riso" as PaletteId,
    layout: "auto" as const,
    vibeWords: [],
  };
  spec.paletteId = paletteId as PaletteId;
  spec.colorDirection = PALETTES[spec.paletteId].label;

  const updated = await db.event.update({
    where: { id: event.id },
    data: { designSpec: JSON.stringify(spec) },
  });
  await emit({
    actorId: hostId,
    verb: "event.restyled",
    objectType: "event",
    objectId: event.id,
    eventId: event.id,
    meta: { paletteId },
  });
  return updated;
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

/** Upcoming nights anyone can browse — link-sharing is the default gate,
 *  but this is the one place to see what's on the calendar. */
export async function discoverEvents() {
  return db.event.findMany({
    where: { startsAt: { gte: new Date() } },
    orderBy: { startsAt: "asc" },
    include: {
      host: { select: { id: true, name: true } },
      rsvps: { where: { status: "in" }, select: { userId: true } },
    },
  });
}

/** Past nights — for the archive half of discover. */
export async function pastEvents(limit = 40) {
  return db.event.findMany({
    where: { startsAt: { lt: new Date() } },
    orderBy: { startsAt: "desc" },
    take: limit,
    include: {
      host: { select: { id: true, name: true } },
      rsvps: { where: { status: "in" }, select: { userId: true } },
    },
  });
}

/** Split any event list into upcoming (soonest first) vs past (most recent first). */
export function splitEventsByDate<T extends { startsAt: Date }>(events: T[]) {
  const now = Date.now();
  const upcoming = events
    .filter((e) => +e.startsAt >= now)
    .sort((a, b) => +a.startsAt - +b.startsAt);
  const past = events
    .filter((e) => +e.startsAt < now)
    .sort((a, b) => +b.startsAt - +a.startsAt);
  return { upcoming, past };
}

// ---------- rsvp ----------

export type RsvpStatus = "in" | "manifesting" | "not_perceived";

export async function rsvp(eventSlug: string, userId: string, status: RsvpStatus) {
  const event = await db.event.findUnique({
    where: { slug: eventSlug },
    include: { rsvps: true },
  });
  if (!event) throw new Error("no such event");
  if (event.hostId === userId)
    throw new Error("you're the host. you don't rsvp to your own party");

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

  const inCount = event.rsvps.filter(
    (r) => r.status === "in" && r.userId !== event.hostId,
  ).length;
  if (status === "in" && inCount >= event.capacity)
    throw new Error("spots are gone. the counter hit zero");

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
  if (event.hostId === userId) return event.address; // the host set it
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

// ---------- door: knock → host stamp → one shot ----------

/** Knocks older than this drop off the host queue. Re-knock at the door. */
export { KNOCK_TTL_MS } from "./door";

const knockFresh = (knockedAt: Date | null | undefined) =>
  !!knockedAt && Date.now() - +knockedAt < KNOCK_TTL_MS;

/** Guest proves they know the live door (QR or code). Does NOT check in —
 *  host must stamp them on the door screen. */
export async function knockAtDoor(
  eventSlug: string,
  userId: string,
  proof: { token?: string; code?: string },
) {
  const event = await db.event.findUnique({ where: { slug: eventSlug } });
  if (!event) throw new Error("no such event");
  if (event.hostId === userId)
    throw new Error("you're the host. you are the door");

  const tokenOk = !!(proof.token && verifyDoorToken(event.id, proof.token));
  const codeOk =
    !!proof.code &&
    proof.code.trim().toLowerCase() === event.secretCode.toLowerCase();
  if (!tokenOk && !codeOk)
    throw new Error("that code didn't open the door. ask the host");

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
  if (r.checkedInAt) return r; // already stamped

  return db.rsvp.update({
    where: { id: r.id },
    data: {
      knockedAt: new Date(),
      checkinVia: tokenOk ? "qr" : "code",
    },
  });
}

/** Host stamps a knocking guest — that is presence. Unlocks the one shot. */
export async function stampGuest(
  eventSlug: string,
  hostId: string,
  guestUserId: string,
) {
  const event = await db.event.findUnique({ where: { slug: eventSlug } });
  if (!event) throw new Error("no such event");
  if (event.hostId !== hostId) throw new Error("host only");
  if (guestUserId === hostId)
    throw new Error("you're the host. you are the door");

  const r = await db.rsvp.findUnique({
    where: { eventId_userId: { eventId: event.id, userId: guestUserId } },
  });
  if (!r) throw new Error("they haven't knocked");
  if (r.checkedInAt) return r;
  if (!knockFresh(r.knockedAt))
    throw new Error("knock went cold. have them scan again");

  const user = await db.user.findUniqueOrThrow({ where: { id: guestUserId } });
  const updated = await db.rsvp.update({
    where: { id: r.id },
    data: { checkedInAt: new Date() },
  });
  await emit({
    actorId: guestUserId,
    verb: "guest.checked_in",
    objectType: "rsvp",
    objectId: r.id,
    eventId: event.id,
    meta: { name: user.name, via: r.checkinVia, stampedBy: hostId },
  });
  return updated;
}

/** Pending knocks for the host door screen. */
export async function listDoorQueue(eventSlug: string, hostId: string) {
  const event = await db.event.findUnique({ where: { slug: eventSlug } });
  if (!event) throw new Error("no such event");
  if (event.hostId !== hostId) throw new Error("host only");

  const since = new Date(Date.now() - KNOCK_TTL_MS);
  const rows = await db.rsvp.findMany({
    where: {
      eventId: event.id,
      userId: { not: hostId },
      checkedInAt: null,
      knockedAt: { gte: since },
    },
    include: { user: true },
    orderBy: { knockedAt: "asc" },
  });

  return rows.map((r) => ({
    userId: r.userId,
    name: r.user.name,
    guestNumber: r.guestNumber,
    hasAvatar: !!r.user.avatarRsvpId,
    knockedAt: r.knockedAt!,
    via: r.checkinVia,
  }));
}

/** @deprecated use knockAtDoor + stampGuest — kept only if anything still imports */
export async function checkIn(
  eventSlug: string,
  userId: string,
  proof: { token?: string; code?: string },
) {
  return knockAtDoor(eventSlug, userId, proof);
}

export async function saveShot(
  eventSlug: string,
  userId: string,
  dataUrl: string,
  selfieDataUrl?: string,
) {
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
  if (
    selfieDataUrl &&
    (!selfieDataUrl.startsWith("data:image/jpeg;base64,") ||
      selfieDataUrl.length > 2_000_000)
  )
    throw new Error("bad selfie");

  const updated = await db.rsvp.update({
    where: { id: r.id },
    data: {
      shotData: dataUrl,
      selfieData: selfieDataUrl ?? null,
      shotAt: new Date(),
    },
  });

  // latest shot becomes the face by default (selfie preferred, composite ok)
  await db.user.update({
    where: { id: userId },
    data: { avatarRsvpId: r.id },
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
    throw new Error("the shots are still developing. reveal opens the morning after");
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

const normalizeLinkedin = (raw: string) => {
  const s = raw.trim().replace(/^@/, "");
  if (!s) return null;
  if (/^https?:\/\//i.test(s)) return s;
  if (/linkedin\.com\//i.test(s)) return `https://${s.replace(/^\/\//, "")}`;
  // bare handle /in/slug or just slug
  const slug = s.replace(/^in\//i, "");
  return `https://www.linkedin.com/in/${slug}`;
};

export async function updateUserSettings(
  userId: string,
  patch: {
    showPhone?: boolean;
    networkOpen?: boolean;
    linkedin?: string | null;
  },
) {
  const linkedin =
    patch.linkedin !== undefined
      ? patch.linkedin
        ? normalizeLinkedin(patch.linkedin)
        : null
      : undefined;

  if (patch.networkOpen === true) {
    const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
    const li = linkedin !== undefined ? linkedin : user.linkedin;
    if (!li) throw new Error("add your linkedin before opening network taps");
  }

  if (linkedin === null && patch.networkOpen !== false) {
    // clearing linkedin forces network closed
    return db.user.update({
      where: { id: userId },
      data: {
        ...(patch.showPhone !== undefined ? { showPhone: patch.showPhone } : {}),
        linkedin: null,
        networkOpen: false,
      },
    });
  }

  return db.user.update({
    where: { id: userId },
    data: {
      ...(patch.showPhone !== undefined ? { showPhone: patch.showPhone } : {}),
      ...(patch.networkOpen !== undefined ? { networkOpen: patch.networkOpen } : {}),
      ...(linkedin !== undefined ? { linkedin } : {}),
    },
  });
}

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
    throw new Error("the taps window closed. 3 days, that was the deal");
  if (fromId === toId) throw new Error("you can't tap yourself. therapy maybe.");

  // taps are for people who went — stamped check-in (host always ok)
  if (fromId !== event.hostId) {
    const me = await db.rsvp.findUnique({
      where: { eventId_userId: { eventId: event.id, userId: fromId } },
    });
    if (!me?.checkedInAt)
      throw new Error("you had to be there to tap");
  }

  if (kind === "network") {
    const me = await db.user.findUniqueOrThrow({ where: { id: fromId } });
    if (!me.networkOpen || !me.linkedin)
      throw new Error(
        "open network taps in settings first (and drop your linkedin)",
      );
  }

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
 *  my matches (with consent state), and connected numbers.
 *  Went = stamped — RSVP alone does not unlock the album. */
export async function revealFor(eventSlug: string, userId: string) {
  const event = await db.event.findUnique({
    where: { slug: eventSlug },
    include: { rsvps: { include: { user: true } } },
  });
  if (!event) throw new Error("no such event");
  if (!event.revealedAt) throw new Error("not developed yet");

  const isHost = event.hostId === userId;
  const mine = event.rsvps.find((r) => r.userId === userId);
  if (!isHost && !mine?.checkedInAt)
    throw new Error("you had to be there. stamped guests only");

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
        // phone for crush/bff · linkedin for network — only after both yeses
        otherPhone:
          m.connectedAt && m.kind !== "network" ? other?.phone ?? null : null,
        otherLinkedin:
          m.connectedAt && m.kind === "network"
            ? other?.linkedin ?? null
            : null,
        myConsent,
        theirConsent,
        connected: !!m.connectedAt,
      };
    }),
  };
}

/** Every shot this user ever took. */
export async function myShots(userId: string) {
  const rows = await db.rsvp.findMany({
    where: { userId, shotData: { not: null } },
    include: { event: true },
    orderBy: { shotAt: "desc" },
  });
  return rows.map((r) => ({
    rsvpId: r.id,
    eventId: r.eventId,
    eventTitle: r.event.title,
    shotAt: r.shotAt,
    shotData: r.shotData!,
    selfieData: r.selfieData,
  }));
}

/** Can this viewer see a specific shot? Owner always; others only if they
 *  also went (stamped check-in) that night. Host of the event always can. */
export async function canViewShot(viewerId: string | null, rsvpId: string) {
  const r = await db.rsvp.findUnique({
    where: { id: rsvpId },
    include: { event: { select: { hostId: true } } },
  });
  if (!r?.shotData) return false;
  if (!viewerId) return false;
  if (viewerId === r.userId) return true;
  if (viewerId === r.event.hostId) return true;
  const shared = await db.rsvp.findFirst({
    where: {
      eventId: r.eventId,
      userId: viewerId,
      checkedInAt: { not: null },
    },
  });
  return !!shared;
}

/** Shots on someone's profile visible to the viewer. */
export async function visibleShots(
  profileUserId: string,
  viewerId: string | null,
) {
  const rows = await db.rsvp.findMany({
    where: { userId: profileUserId, shotData: { not: null } },
    include: { event: true },
    orderBy: { shotAt: "desc" },
  });
  const visible = [];
  for (const r of rows) {
    if (await canViewShot(viewerId, r.id)) {
      visible.push({
        rsvpId: r.id,
        eventTitle: r.event.title,
        shotAt: r.shotAt,
        shotData: r.shotData!,
        selfieData: r.selfieData,
      });
    }
  }
  return visible;
}

/** Polaroid face: selfie preferred, else the composite one shot. */
export async function userFace(userId: string) {
  await ensureAvatar(userId);
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user?.avatarRsvpId) return null;
  const r = await db.rsvp.findUnique({
    where: { id: user.avatarRsvpId },
    include: { event: true },
  });
  if (!r || r.userId !== userId) return null;
  const image = r.selfieData ?? r.shotData;
  if (!image) return null;
  return {
    imageData: image,
    selfieData: r.selfieData,
    eventTitle: r.event.title,
    shotAt: r.shotAt,
    rsvpId: r.id,
  };
}

/** If no face set (or dead), default to the latest one shot. */
export async function ensureAvatar(userId: string) {
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) return null;

  if (user.avatarRsvpId) {
    const current = await db.rsvp.findUnique({ where: { id: user.avatarRsvpId } });
    if (
      current &&
      current.userId === userId &&
      (current.selfieData || current.shotData)
    ) {
      return current;
    }
  }

  const latest = await db.rsvp.findFirst({
    where: { userId, shotData: { not: null } },
    orderBy: { shotAt: "desc" },
  });
  if (!latest) return null;

  await db.user.update({
    where: { id: userId },
    data: { avatarRsvpId: latest.id },
  });
  return latest;
}

/** Wear a specific one shot as your face. */
export async function setAvatar(userId: string, rsvpId: string | null) {
  if (rsvpId) {
    const r = await db.rsvp.findUnique({ where: { id: rsvpId } });
    if (!r || r.userId !== userId || !(r.selfieData || r.shotData))
      throw new Error("that shot isn't yours to wear");
  }
  return db.user.update({
    where: { id: userId },
    data: { avatarRsvpId: rsvpId },
  });
}

/** Remint once if the handle is long, dotted, or otherwise illegal. */
export async function remintUsernameIfNeeded(userId: string) {
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user || !needsRemint(user.name)) return user;
  const name = await uniqueFromHint(stemFromLegacy(user.name), userId);
  return db.user.update({ where: { id: userId }, data: { name } });
}

/** Everyone this user double-yes connected with, newest first. */
export async function myConnections(userId: string) {
  const rows = await db.connection.findMany({
    where: {
      connectedAt: { not: null },
      OR: [{ aId: userId }, { bId: userId }],
    },
    include: { event: true },
    orderBy: { connectedAt: "desc" },
  });
  const otherIds = rows.map((c) => (c.aId === userId ? c.bId : c.aId));
  const others = await db.user.findMany({ where: { id: { in: otherIds } } });
  const byId = new Map(others.map((u) => [u.id, u]));
  return rows.map((c) => {
    const other = byId.get(c.aId === userId ? c.bId : c.aId);
    return {
      id: c.id,
      kind: c.kind,
      name: other?.name ?? "someone",
      phone: c.kind === "network" ? null : other?.phone ?? null,
      linkedin: c.kind === "network" ? other?.linkedin ?? null : null,
      eventTitle: c.event.title,
      connectedAt: c.connectedAt!,
    };
  });
}

/** Agent context helper: a user's recent activity across events. */
export async function recentActivity(userId: string, limit = 20) {
  return db.activityLog.findMany({
    where: { actorId: userId },
    orderBy: { at: "desc" },
    take: limit,
  });
}
