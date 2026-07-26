import { db } from "./db";
import { classifyCategory, isCategoryId } from "./categories";
import { daypart } from "./daypart";
import { DEFAULT_TZ } from "./timezone";
import { assertClean } from "./moderation";
import {
  DOORS_OPEN_BEFORE_MS,
  DOORS_CLOSE_AFTER_MS,
  RSVP_CLOSE_AFTER_MS,
} from "./event-window";
import { emit } from "./events";
import { verifyDoorToken } from "./door";
import { mediaUrl } from "./storage";
import { pickFinePrint, pickPack, STYLE_PACKS } from "./stylepacks";
import { needsRemint, uniqueFromHint, stemFromLegacy } from "./usernames";
import {
  extractDesignSpec,
  parseDesignSpec,
  readableInk,
  rollLook,
  FLAIR_IDS,
  PALETTES,
  PAPER_TINTS,
  POSTER_MODE_IDS,
  type DesignSpec,
  type FlairId,
  type PaletteId,
  type PaperTintId,
  type PosterMode,
} from "./design-spec";
import {
  TEXT_EFFECT_IDS,
  TITLE_FONTS,
  type TextEffectId,
  type TitleFontId,
} from "./poster-fonts";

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
    .slice(0, 32) || "hang";

const CODE_WORDS = ["disco", "tigre", "lemon", "vinyl", "comet", "mango"];
const makeCode = () =>
  `${CODE_WORDS[Math.floor(Math.random() * CODE_WORDS.length)]}${Math.floor(
    10 + Math.random() * 89,
  )}`;

const rand = (n: number) => Math.random().toString(36).slice(2, 2 + n);

export const TAPS_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;

/** Stable taps-close copy — format once on the server to avoid hydration drift. */
export function formatTapsClose(d: Date) {
  const weekday = d.toLocaleDateString("en-US", { weekday: "long" });
  const time = d
    .toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: d.getMinutes() ? "2-digit" : undefined,
      hour12: true,
    })
    .toLowerCase();
  return `${weekday.toLowerCase()} ${time}`.replace(/,/g, "");
}

// ---------- events ----------

export const VISIBILITIES = ["open", "unlisted", "private"] as const;
export type Visibility = (typeof VISIBILITIES)[number];

export interface CreateEventInput {
  title: string;
  startsAt: Date;
  address: string;
  capacity: number;
  byob?: boolean;
  stylePack?: string;
  vibe?: string;
  finePrint?: string;
  /** open (discover + link) | unlisted (link only) | private (invite key) */
  visibility?: Visibility;
  /** browse category; omit to auto-classify from the sentence */
  category?: string;
  /** the host's raw sentence — the design-spec extractor reads this */
  sourceText?: string;
  /** IANA zone the wall-clock startsAt was entered in (venue's zone) */
  timezone?: string;
}

/** The one access rule for private nights — and it now requires a face:
 *  a leaked link alone shows the door, never the party. A signed-in viewer
 *  gets in as the host, someone on the list, a holder of the group key
 *  (?k= — the "bring your people" tier), or through a personal invite
 *  they've redeemed (?i= — the "you specifically" tier). */
export async function hasEventAccess(
  event: {
    id: string;
    visibility: string;
    hostId: string;
    inviteKey: string | null;
  },
  viewerId: string | null | undefined,
  key?: string | null,
): Promise<boolean> {
  if (event.visibility !== "private") return true;
  if (!viewerId) return false;
  if (viewerId === event.hostId) return true;
  if (key && event.inviteKey && key === event.inviteKey) return true;
  const rsvp = await db.rsvp.findUnique({
    where: { eventId_userId: { eventId: event.id, userId: viewerId } },
    select: { id: true },
  });
  if (rsvp) return true;
  const redemption = await db.inviteRedemption.findFirst({
    where: { userId: viewerId, invite: { eventId: event.id, revokedAt: null } },
    select: { id: true },
  });
  return !!redemption;
}

// ---------- personal invites (private nights) ----------

/** A personal link (?i=) admits its FIRST signed-in visitor and binds to
 *  them. Forwarded after that, it only ever re-admits the same account —
 *  and the redemption row tells the host whose link walked in. */
export async function redeemInvite(
  eventId: string,
  token: string,
  userId: string,
): Promise<boolean> {
  const invite = await db.invite.findUnique({
    where: { token },
    include: { redemptions: true },
  });
  if (!invite || invite.eventId !== eventId || invite.revokedAt) return false;
  if (invite.redemptions.some((r) => r.userId === userId)) return true;
  if (invite.redemptions.length >= invite.maxUses) return false;
  await db.inviteRedemption.create({ data: { inviteId: invite.id, userId } });
  await emit({
    actorId: userId,
    verb: "invite.redeemed",
    objectType: "invite",
    objectId: invite.id,
    eventId,
    meta: { label: invite.label },
  });
  return true;
}

/** Could this token still admit someone new? Decides whether the locked
 *  door offers a sign-in gate or just stays shut. */
export async function inviteUsable(eventId: string, token?: string | null) {
  if (!token) return false;
  const invite = await db.invite.findUnique({
    where: { token },
    include: { _count: { select: { redemptions: true } } },
  });
  return (
    !!invite &&
    invite.eventId === eventId &&
    !invite.revokedAt &&
    invite._count.redemptions < invite.maxUses
  );
}

export async function createInvite(
  hostId: string,
  slug: string,
  label: string,
  maxUses = 1,
) {
  const event = await db.event.findUnique({ where: { slug } });
  if (!event) throw new Error("no such event");
  if (event.hostId !== hostId) throw new Error("only the host writes invites");
  const clean = label.trim().slice(0, 40);
  if (!clean) throw new Error("an invite needs a name on it");
  const invite = await db.invite.create({
    data: {
      token: rand(12),
      eventId: event.id,
      label: clean,
      maxUses: Math.max(1, Math.min(50, Math.round(maxUses) || 1)),
    },
  });
  await emit({
    actorId: hostId,
    verb: "invite.created",
    objectType: "invite",
    objectId: invite.id,
    eventId: event.id,
    meta: { label: clean },
  });
  return invite;
}

export async function revokeInvite(hostId: string, slug: string, inviteId: string) {
  const event = await db.event.findUnique({ where: { slug } });
  if (!event) throw new Error("no such event");
  if (event.hostId !== hostId) throw new Error("only the host kills invites");
  const invite = await db.invite.findUnique({ where: { id: inviteId } });
  if (!invite || invite.eventId !== event.id) throw new Error("no such invite");
  if (invite.revokedAt) return invite;
  const updated = await db.invite.update({
    where: { id: inviteId },
    data: { revokedAt: new Date() },
  });
  await emit({
    actorId: hostId,
    verb: "invite.revoked",
    objectType: "invite",
    objectId: inviteId,
    eventId: event.id,
    meta: { label: invite.label },
  });
  return updated;
}

export async function listInvites(hostId: string, slug: string) {
  const event = await db.event.findUnique({ where: { slug } });
  if (!event) throw new Error("no such event");
  if (event.hostId !== hostId) throw new Error("only the host sees invites");
  return db.invite.findMany({
    where: { eventId: event.id },
    orderBy: { createdAt: "desc" },
    include: {
      redemptions: {
        include: { user: { select: { name: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });
}

/** Titles are vibes; the logistics box owns when + where. Strip times and
 *  any address tail the host's sentence dragged in ("taco night 7pm at
 *  5127 forbes ave" → "taco night"). Never empties the title. */
export function tidyTitle(raw: string, address?: string): string {
  let t = ` ${raw.trim().toLowerCase()} `;
  // clock times + bare day words
  t = t.replace(/\b\d{1,2}(:\d{2})?\s*(am|pm)\b/gi, " ");
  t = t.replace(/\b(tonight|tomorrow|this (fri|sat|sun)(day|urday)?)\b/gi, " ");
  // "at/on/@ <rest>" tails that overlap the address
  const addrWords = new Set(
    (address ?? "").toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2),
  );
  const m = t.match(/\s(at|on|@)\s(.+)$/);
  if (m) {
    const tailWords = m[2].split(/[^a-z0-9]+/).filter((w) => w.length > 2);
    const overlap = tailWords.filter((w) => addrWords.has(w)).length;
    if (tailWords.length > 0 && overlap / tailWords.length >= 0.5) {
      t = t.slice(0, m.index);
    }
  }
  const clean = t.replace(/\s{2,}/g, " ").replace(/[\s,·-]+$/g, "").trim();
  return clean || raw.trim().toLowerCase();
}

/** The agent's opening line in a new room — a prompt that sparks talk,
 *  rotating so it never feels canned. This is the agent-as-character. */
const SPARK_OPENERS = [
  "room's open ✶ who's on aux?",
  "the door's unlocked. what's everyone bringing?",
  "first one here. who's actually pulling up?",
  "set the tone — one song that IS this night?",
  "no photos in here — that's what the reveal is for. just talk ✶",
  "who needs a ride, who's driving?",
  "dress code check — what are we wearing?",
];
const sparkOpener = () =>
  SPARK_OPENERS[Math.floor(Math.random() * SPARK_OPENERS.length)];

function referenceModeFor(text: string): PosterMode | null {
  const hay = ` ${text.toLowerCase()} `;
  const hits: [PosterMode, RegExp][] = [
    ["brunchBlue", /\bbrunch\b|\bbreakfast\b/],
    ["newspaperCocktail", /\bnewspaper\b|\bpress\b|\bcocktail hour\b/],
    ["discoCup", /\bdisco birthday\b|\bmirrorball\b|\bdisco cup\b/],
    ["playingCard", /\bcasino\b|\bpoker\b|\bcard night\b|\bqueen card\b/],
    ["hotline", /\bhotline\b|\bdisco is calling\b|\bphone\b/],
    ["cakeSketch", /\bcake\b|\bcandles\b/],
    ["pizzaSketch", /\bpizza\b|\bslice\b/],
    ["picnic", /\bpicnic\b|\bsave the date\b/],
  ];
  return hits.find(([, re]) => re.test(hay))?.[0] ?? null;
}

export async function createEvent(hostId: string, input: CreateEventInput) {
  const title = tidyTitle(input.title, input.address);
  if (!title) throw new Error("an event needs a name");
  if (!input.address.trim()) throw new Error("an event needs an address");
  // the title + vibe land on a public poster — screen before it's minted
  await assertClean(`${title} ${input.vibe ?? ""}`, "invite");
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

  // the vibe library is the real art director: infer it from the host's own
  // words and let its preset drive the whole look. the extractor's picks
  // survive only where the vibe doesn't care.
  const { inferVibe, vibeById: lookupVibe } = await import("./vibes");
  const vibeId = inferVibe(
    input.sourceText?.trim() || [title, input.vibe].filter(Boolean).join(", "),
  );
  const vp = lookupVibe(vibeId)!;
  spec.accent = vp.accent;
  spec.accentB = vp.accentB;
  spec.paperTint = vp.paperTint;
  spec.titleFont = vp.titleFont;
  spec.textEffect = vp.textEffect;
  spec.flair = vp.flair;
  spec.posterMode = vp.posterMode;
  spec.posterMode =
    referenceModeFor(input.sourceText?.trim() || [title, input.vibe].filter(Boolean).join(", ")) ??
    spec.posterMode;

  const event = await db.event.create({
    data: {
      slug: `${slugify(title)}-${rand(4)}`,
      title,
      hostId,
      startsAt: input.startsAt,
      timezone: input.timezone ?? DEFAULT_TZ,
      address: input.address.trim(),
      capacity,
      byob: !!input.byob,
      stylePack: pack,
      vibe,
      finePrint: input.finePrint?.toLowerCase() ?? pickFinePrint(title),
      secretCode: makeCode(),
      visibility: VISIBILITIES.includes(input.visibility!) ? input.visibility! : "open",
      inviteKey: rand(12), // every event gets one, so going private later is instant
      // explicit pick wins; otherwise the keyword classifier files the sentence
      category:
        input.category && isCategoryId(input.category)
          ? input.category
          : classifyCategory(
              input.sourceText?.trim() || [title, input.vibe].filter(Boolean).join(", "),
            ),
      designSpec: JSON.stringify(spec),
    },
  });

  // print the vibe's background off the critical path — creation returns
  // immediately; the collage upgrades itself on the next paint
  import("./poster-bg").then(({ generatePosterBg, aiBgEnabled }) => {
    if (aiBgEnabled()) void generatePosterBg(event.id, vibeId);
  });

  // the agent opens the room with a spark — a vibe prompt, not a system
  // notice — so the chat starts as a conversation, not an empty box
  await db.chatMessage.create({
    data: { eventId: event.id, userId: null, kind: "spark", body: sparkOpener() },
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

export interface RestylePatch {
  paletteId?: string;
  paperTint?: string;
  titleFont?: string;
  textEffect?: string;
  flair?: string;
  /** whole-sheet composition — classic flyer, collage, or big type */
  posterMode?: string;
  /** free ink hexes — validated through the readability gate */
  accent?: string;
  accentB?: string;
}

/** Host restyles any knob of their invite — palette, paper, type, effect, flair. */
export async function restyleEvent(hostId: string, slug: string, patch: RestylePatch) {
  const event = await db.event.findUnique({ where: { slug } });
  if (!event) throw new Error("no such event");
  if (event.hostId !== hostId) throw new Error("only the host restyles the invite");
  if (patch.paletteId !== undefined && !(patch.paletteId in PALETTES))
    throw new Error("unknown palette");
  if (patch.paperTint !== undefined && !(patch.paperTint in PAPER_TINTS))
    throw new Error("unknown paper tint");
  if (patch.titleFont !== undefined && !(patch.titleFont in TITLE_FONTS))
    throw new Error("unknown title font");
  if (
    patch.textEffect !== undefined &&
    !TEXT_EFFECT_IDS.includes(patch.textEffect as TextEffectId)
  )
    throw new Error("unknown text effect");
  if (patch.flair !== undefined && !FLAIR_IDS.includes(patch.flair as FlairId))
    throw new Error("unknown flair");
  if (patch.posterMode !== undefined && !POSTER_MODE_IDS.includes(patch.posterMode as PosterMode))
    throw new Error("unknown poster mode");
  if (patch.accent !== undefined && !readableInk(patch.accent))
    throw new Error("that ink won't read on paper");
  if (patch.accentB !== undefined && !readableInk(patch.accentB))
    throw new Error("that ink won't read on paper");

  const spec: DesignSpec = parseDesignSpec(event.designSpec) ?? {
    eventType: "party",
    mood: "warm",
    formality: "casual",
    colorDirection: "",
    paletteId: "riso",
    layout: "auto",
    vibeWords: [],
  };
  if (patch.paletteId !== undefined) {
    spec.paletteId = patch.paletteId as PaletteId;
    spec.colorDirection = PALETTES[spec.paletteId].label;
  }
  if (patch.paperTint !== undefined) spec.paperTint = patch.paperTint as PaperTintId;
  if (patch.titleFont !== undefined) spec.titleFont = patch.titleFont as TitleFontId;
  if (patch.textEffect !== undefined) spec.textEffect = patch.textEffect as TextEffectId;
  if (patch.flair !== undefined) spec.flair = patch.flair as FlairId;
  if (patch.posterMode !== undefined) spec.posterMode = patch.posterMode as PosterMode;
  if (patch.accent !== undefined) spec.accent = patch.accent.toUpperCase();
  if (patch.accentB !== undefined) spec.accentB = patch.accentB.toUpperCase();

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
    meta: { ...patch },
  });
  return updated;
}

/** Host picks one of the palette variants for their invite. */
export async function setEventPalette(hostId: string, slug: string, paletteId: string) {
  return restyleEvent(hostId, slug, { paletteId });
}

/** One tap, whole new look: two fresh inks + sheet + type + effect + flair,
 *  all rolled at once. The host never picks colors — they just re-roll. */
export async function shuffleEventLook(hostId: string, slug: string) {
  return restyleEvent(hostId, slug, rollLook());
}

/** The vibe library — one tap applies a whole named look, and (when the AI
 *  flag is on) prints a collage background for it, once, cached forever. */
export async function applyVibe(hostId: string, slug: string, vibeId: string) {
  const { vibeById } = await import("./vibes");
  const vibe = vibeById(vibeId);
  if (!vibe) throw new Error("unknown vibe");
  const updated = await restyleEvent(hostId, slug, {
    accent: vibe.accent,
    accentB: vibe.accentB,
    paperTint: vibe.paperTint,
    titleFont: vibe.titleFont,
    textEffect: vibe.textEffect,
    flair: vibe.flair,
    posterMode: vibe.posterMode,
  });
  // a vibe swap orphans the old background either way
  await db.event.update({
    where: { id: updated.id },
    data: { posterBgRef: null },
  });
  const { generatePosterBg, aiBgEnabled } = await import("./poster-bg");
  if (aiBgEnabled()) await generatePosterBg(updated.id, vibeId);
  return updated;
}

export async function updateEvent(
  hostId: string,
  slug: string,
  patch: Partial<Pick<CreateEventInput, "title" | "address" | "capacity" | "startsAt" | "vibe" | "finePrint" | "stylePack" | "visibility">> & {
    about?: string | null;
  },
) {
  const event = await db.event.findUnique({ where: { slug } });
  if (!event) throw new Error("no such event");
  if (event.hostId !== hostId) throw new Error("only the host can edit");
  if (patch.visibility && !VISIBILITIES.includes(patch.visibility))
    throw new Error("visibility is open, unlisted, or private");
  const rescheduled =
    patch.startsAt && +patch.startsAt !== +event.startsAt;
  const updated = await db.event.update({
    where: { id: event.id },
    data: {
      ...(patch.title ? { title: patch.title.toLowerCase() } : {}),
      ...(patch.address ? { address: patch.address } : {}),
      ...(patch.capacity ? { capacity: patch.capacity } : {}),
      ...(patch.startsAt ? { startsAt: patch.startsAt } : {}),
      ...(patch.vibe !== undefined ? { vibe: patch.vibe.toLowerCase() } : {}),
      ...(patch.finePrint ? { finePrint: patch.finePrint.toLowerCase() } : {}),
      ...(patch.about !== undefined
        ? { about: patch.about?.trim().slice(0, 500) || null }
        : {}),
      ...(patch.stylePack && patch.stylePack in STYLE_PACKS
        ? { stylePack: patch.stylePack }
        : {}),
      ...(patch.visibility
        ? {
            visibility: patch.visibility,
            // pre-inviteKey events mint one the moment they go private
            ...(event.inviteKey ? {} : { inviteKey: rand(12) }),
          }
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
  if (rescheduled) {
    await emit({
      actorId: hostId,
      verb: "event.rescheduled",
      objectType: "event",
      objectId: event.id,
      eventId: event.id,
      meta: { slug: updated.slug, title: updated.title, startsAt: updated.startsAt.toISOString() },
    });
  }
  return updated;
}

/** Host calls it off. Everyone who said yes hears immediately; the page
 *  freezes rsvps and wears the notice. */
export async function cancelEvent(hostId: string, slug: string, reason?: string) {
  const event = await db.event.findUnique({ where: { slug } });
  if (!event) throw new Error("no such event");
  if (event.hostId !== hostId) throw new Error("only the host can cancel");
  if (event.canceledAt) return event;
  const updated = await db.event.update({
    where: { id: event.id },
    data: { canceledAt: new Date() },
  });
  await emit({
    actorId: hostId,
    verb: "event.canceled",
    objectType: "event",
    objectId: event.id,
    eventId: event.id,
    meta: { slug: event.slug, title: event.title, reason: reason?.slice(0, 140) },
  });
  return updated;
}

export async function myEvents(userId: string) {
  return db.event.findMany({
    where: { OR: [{ hostId: userId }, { rsvps: { some: { userId } } }] },
    orderBy: { startsAt: "desc" },
    include: {
      host: { select: { id: true, name: true } },
      rsvps: {
        select: { userId: true, status: true, checkedInAt: true, guestNumber: true },
      },
    },
  });
}

/** Upcoming nights anyone can browse — link-sharing is the default gate,
 *  but this is the one place to see what's on the calendar. */
export async function discoverEvents() {
  return db.event.findMany({
    where: { startsAt: { gte: new Date() }, visibility: "open" },
    orderBy: { startsAt: "asc" },
    include: {
      host: { select: { id: true, name: true } },
      rsvps: {
        select: { userId: true, status: true, checkedInAt: true },
      },
    },
  });
}

/** Upcoming public events in one browse category — the /c/[category] list.
 *  Only `open` visibility ever shows here; private nights stay invisible. */
export async function categoryEvents(category: string) {
  return db.event.findMany({
    where: { startsAt: { gte: new Date() }, visibility: "open", category },
    orderBy: { startsAt: "asc" },
    include: {
      host: { select: { id: true, name: true } },
      rsvps: {
        select: { userId: true, status: true, checkedInAt: true },
      },
    },
  });
}

/** Past nights — for the archive half of discover. */
export async function pastEvents(limit = 40) {
  return db.event.findMany({
    where: { startsAt: { lt: new Date() }, visibility: "open" },
    orderBy: { startsAt: "desc" },
    take: limit,
    include: {
      host: { select: { id: true, name: true } },
      rsvps: {
        select: { userId: true, status: true, checkedInAt: true },
      },
    },
  });
}

/** Honest headline numbers for the cold-visitor landing — real counts from
 *  the db, never invented. The landing decides whether there's enough here
 *  to show (a fresh install has nothing to brag about, so it stays quiet). */
export async function landingStats() {
  const [nights, shots, rsvps] = await Promise.all([
    db.event.count(),
    // a "developed" shot = a capture on a night that has revealed
    db.rsvp.count({
      where: { shotAt: { not: null }, event: { revealedAt: { not: null } } },
    }),
    db.rsvp.count({ where: { status: "in" } }),
  ]);
  return { nights, shots, rsvps };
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

export type RsvpStatus = "in" | "manifesting" | "not_perceived" | "waitlist";

export async function rsvp(
  eventSlug: string,
  userId: string,
  status: RsvpStatus,
  inviteKey?: string | null,
) {
  const event = await db.event.findUnique({
    where: { slug: eventSlug },
    include: { rsvps: true },
  });
  if (!event) throw new Error("no such event");
  if (!(await hasEventAccess(event, userId, inviteKey)))
    throw new Error(`this ${daypart(event.startsAt)} is private — you need the invite link`);
  if (event.canceledAt)
    throw new Error(`this ${daypart(event.startsAt)} was called off`);
  // the list freezes 15 min into the night — from then on the only way in
  // is the door itself (checkInAtDoor creates walk-in rsvps with proof)
  if (Date.now() > +event.startsAt + RSVP_CLOSE_AFTER_MS)
    throw new Error(`rsvps closed when the ${daypart(event.startsAt)} started ✶ at the door? the code still gets you in`);
  if (event.hostId === userId)
    throw new Error("you're the host. you don't rsvp to what you're hosting");

  const existing = event.rsvps.find((r) => r.userId === userId);
  const user = await db.user.findUniqueOrThrow({ where: { id: userId } });

  const inCount = event.rsvps.filter(
    (r) => r.status === "in" && r.userId !== event.hostId && r.userId !== userId,
  ).length;
  // full house: a yes becomes a waitlist spot instead of an error
  const effective = status === "in" && inCount >= event.capacity ? "waitlist" : status;

  if (existing) {
    const freedSpot = existing.status === "in" && effective !== "in";
    const updated = await db.rsvp.update({
      where: { id: existing.id },
      data: { status: effective },
    });
    await emit({
      actorId: userId,
      verb: "rsvp.updated",
      objectType: "rsvp",
      objectId: updated.id,
      eventId: event.id,
      meta: { status: effective, name: user.name, guestNumber: updated.guestNumber },
    });
    if (freedSpot) await promoteFromWaitlist(event.id);
    return updated;
  }

  const guestNumber = event.rsvps.length + 1;
  const created = await db.rsvp.create({
    data: { eventId: event.id, userId, status: effective, guestNumber },
  });
  await emit({
    actorId: userId,
    verb: "rsvp.created",
    objectType: "rsvp",
    objectId: created.id,
    eventId: event.id,
    meta: { status: effective, name: user.name, guestNumber, slug: event.slug },
  });
  return created;
}

/** A spot opened — the oldest waitlisted guest slides in, and hears about it. */
async function promoteFromWaitlist(eventId: string) {
  const event = await db.event.findUnique({
    where: { id: eventId },
    include: { rsvps: { include: { user: true } } },
  });
  if (!event || event.canceledAt) return;
  const inCount = event.rsvps.filter(
    (r) => r.status === "in" && r.userId !== event.hostId,
  ).length;
  if (inCount >= event.capacity) return;
  const next = event.rsvps
    .filter((r) => r.status === "waitlist")
    .sort((a, b) => +a.createdAt - +b.createdAt)[0];
  if (!next) return;

  await db.rsvp.update({ where: { id: next.id }, data: { status: "in" } });
  await emit({
    actorId: next.userId,
    verb: "rsvp.promoted",
    objectType: "rsvp",
    objectId: next.id,
    eventId: event.id,
    meta: { name: next.user.name, guestNumber: next.guestNumber, slug: event.slug },
  });
  // tell them directly — a promotion nobody notices is a no-show
  const { sendWhatsApp } = await import("./whatsapp");
  await sendWhatsApp(
    next.user.phone,
    `a spot opened at "${event.title}" ♥ you're in. № ${String(next.guestNumber).padStart(3, "0")}.`,
  ).catch(() => {});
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
  inviteKey?: string | null,
) {
  const event = await db.event.findUnique({ where: { slug: eventSlug } });
  if (!event) throw new Error("no such event");
  // userId null = the agent — always allowed to speak
  if (userId && !(await hasEventAccess(event, userId, inviteKey)))
    throw new Error(`this ${daypart(event.startsAt)} is private — you need the invite link`);
  // the chat is for the list — host or anyone with an rsvp, not passersby
  if (userId && userId !== event.hostId) {
    const onList = await db.rsvp.findUnique({
      where: { eventId_userId: { eventId: event.id, userId } },
      select: { id: true },
    });
    if (!onList) throw new Error("rsvp to join the chat");
  }
  const clean = body.trim();
  if (!clean) throw new Error("empty message");
  // human posts are public to the room — moderate them; the agent (null) is trusted
  if (userId) await assertClean(clean, "message");
  return db.chatMessage.create({
    data: { eventId: event.id, userId, body: clean.slice(0, 500), kind },
  });
}

/** the room's reactions — a fixed, tasteful set (no free emoji soup). */
export const REACTIONS = ["❤️", "😂", "🔥", "🙌", "👀"] as const;
export type Reaction = (typeof REACTIONS)[number];

/** Toggle a tap-reaction on a message. Same access as speaking: you have to
 *  be on the list. Returns nothing — the poll picks up the new counts. */
export async function toggleChatReaction(
  eventSlug: string,
  userId: string,
  messageId: string,
  emoji: string,
) {
  if (!REACTIONS.includes(emoji as Reaction)) throw new Error("not a reaction");
  const event = await db.event.findUnique({ where: { slug: eventSlug } });
  if (!event) throw new Error("no such event");
  // the message must belong to this event (no cross-room reacting)
  const msg = await db.chatMessage.findUnique({
    where: { id: messageId },
    select: { eventId: true },
  });
  if (!msg || msg.eventId !== event.id) throw new Error("no such message");
  // on the list = host or an rsvp; passersby can't react
  if (userId !== event.hostId) {
    const onList = await db.rsvp.findUnique({
      where: { eventId_userId: { eventId: event.id, userId } },
      select: { id: true },
    });
    if (!onList) throw new Error("rsvp to react");
  }
  const existing = await db.chatReaction.findUnique({
    where: { messageId_userId_emoji: { messageId, userId, emoji } },
  });
  if (existing) {
    await db.chatReaction.delete({ where: { id: existing.id } });
    return { on: false };
  }
  await db.chatReaction.create({ data: { messageId, userId, emoji } });
  return { on: true };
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
    meta: { slug: event.slug, title: event.title },
  });
}

// ---------- door: QR or code → check in → one shot ----------

export { DOORS_OPEN_BEFORE_MS, DOORS_CLOSE_AFTER_MS };

export type EventPhase = "upcoming" | "doors" | "over" | "canceled";

/** Where a night sits on its timeline — the one clock every gate reads. */
export function eventPhase(event: {
  startsAt: Date;
  canceledAt?: Date | null;
}): EventPhase {
  if (event.canceledAt) return "canceled";
  const now = Date.now();
  if (now < +event.startsAt - DOORS_OPEN_BEFORE_MS) return "upcoming";
  if (now > +event.startsAt + DOORS_CLOSE_AFTER_MS) return "over";
  return "doors";
}

/** Guest proves they know the live door (QR or code). Checks them in immediately. */
export async function checkInAtDoor(
  eventSlug: string,
  userId: string,
  proof: { token?: string; code?: string },
) {
  const event = await db.event.findUnique({ where: { slug: eventSlug } });
  if (!event) throw new Error("no such event");
  if (event.hostId === userId)
    throw new Error("you're the host. you are the door");
  const phase = eventPhase(event);
  if (phase === "canceled")
    throw new Error(`this ${daypart(event.startsAt)} was called off`);
  if (phase === "upcoming")
    throw new Error(`doors open an hour before the ${daypart(event.startsAt)} starts`);
  if (phase === "over")
    throw new Error(`that ${daypart(event.startsAt)} already happened ✶ the door is closed`);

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
  if (r.checkedInAt) return r;

  const via = tokenOk ? "qr" : "code";
  const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
  const updated = await db.rsvp.update({
    where: { id: r.id },
    data: { checkedInAt: new Date(), checkinVia: via },
  });
  await emit({
    actorId: userId,
    verb: "guest.checked_in",
    objectType: "rsvp",
    objectId: r.id,
    eventId: event.id,
    meta: { name: user.name, via },
  });
  return updated;
}

/** @deprecated use checkInAtDoor */
export async function knockAtDoor(
  eventSlug: string,
  userId: string,
  proof: { token?: string; code?: string },
) {
  return checkInAtDoor(eventSlug, userId, proof);
}

export async function checkIn(
  eventSlug: string,
  userId: string,
  proof: { token?: string; code?: string },
) {
  return checkInAtDoor(eventSlug, userId, proof);
}

export async function saveShot(
  eventSlug: string,
  userId: string,
  dataUrl: string,
  selfieDataUrl?: string,
) {
  const event = await db.event.findUnique({ where: { slug: eventSlug } });
  if (!event) throw new Error("no such event");
  // the one shot belongs to the night itself — not before, not days after
  if (Date.now() < +event.startsAt)
    throw new Error(`the ${daypart(event.startsAt)} hasn't started ✶ your shot waits`);
  if (eventPhase(event) === "over")
    throw new Error(`that ${daypart(event.startsAt)} is over ✶ the roll is closed`);
  let r = await db.rsvp.findUnique({
    where: { eventId_userId: { eventId: event.id, userId } },
  });
  if (!r?.checkedInAt) {
    if (userId !== event.hostId)
      throw new Error("check in at the door first");
    // the host IS the door — their shot self-stamps, same row as a walk-in,
    // so the album, taps, and counters treat them like anyone in the room
    const count = await db.rsvp.count({ where: { eventId: event.id } });
    r = r
      ? await db.rsvp.update({
          where: { id: r.id },
          data: { status: "in", checkedInAt: new Date(), checkinVia: "host" },
        })
      : await db.rsvp.create({
          data: {
            eventId: event.id,
            userId,
            status: "in",
            guestNumber: count + 1,
            checkedInAt: new Date(),
            checkinVia: "host",
          },
        });
  }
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

  // shots live in media storage, not the db — the row keeps a small ref
  const { saveMedia } = await import("./storage");
  const shotRef = await saveMedia("shots", r.id, dataUrl);
  const selfieRef = selfieDataUrl
    ? await saveMedia("selfies", r.id, selfieDataUrl)
    : null;

  const updated = await db.rsvp.update({
    where: { id: r.id },
    data: {
      shotData: shotRef,
      selfieData: selfieRef,
      shotAt: new Date(),
    },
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

const DEVELOP_AFTER_MS = 12 * 60 * 60 * 1000;

/** Shots develop 12 hours after the event starts — same for every night. */
export const developAt = (startsAt: Date) =>
  new Date(+startsAt + DEVELOP_AFTER_MS);

export async function publishReveal(eventSlug: string, force = false) {
  const event = await db.event.findUnique({ where: { slug: eventSlug } });
  if (!event) throw new Error("no such event");
  if (event.revealedAt) return event;
  if (!force && Date.now() < +developAt(event.startsAt))
    throw new Error(
      `the shots are still developing. reveal opens 12 hours after the ${daypart(event.startsAt)} starts`,
    );
  const updated = await db.event.update({
    where: { id: event.id },
    data: { revealedAt: new Date() },
  });

  // faces develop with the album — not when the shutter fires.
  // the default face follows the latest shot; a hand-picked one stays put.
  const shots = await db.rsvp.findMany({
    where: { eventId: event.id, shotData: { not: null } },
    select: { id: true, userId: true },
  });
  for (const r of shots) {
    await db.user.updateMany({
      where: { id: r.userId, avatarPinned: false },
      data: { avatarRsvpId: r.id },
    });
  }

  await emit({
    verb: "reveal.published",
    objectType: "event",
    objectId: event.id,
    eventId: event.id,
    meta: { slug: event.slug },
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

  // one hour out = doors open. the last buzz before the night starts.
  const doorsSoon = await db.event.findMany({
    where: {
      hourNudgedAt: null,
      canceledAt: null,
      startsAt: { gt: now, lte: new Date(+now + DOORS_OPEN_BEFORE_MS) },
    },
  });
  for (const e of doorsSoon) {
    await db.event.update({
      where: { id: e.id },
      data: { hourNudgedAt: now },
    });
    await emit({
      verb: "event.starting_soon",
      objectType: "event",
      objectId: e.id,
      eventId: e.id,
      meta: { slug: e.slug, title: e.title },
    });
  }

  const unrevealed = await db.event.findMany({
    where: { revealedAt: null, startsAt: { lt: now } },
  });
  let revealed = 0;
  for (const e of unrevealed) {
    if (now >= developAt(e.startsAt)) {
      await publishReveal(e.slug);
      revealed++;
    }
  }

  // taps close 3 days after the reveal — nudge with ~1 day left
  const tapsClosing = await db.event.findMany({
    where: {
      tapsNudgedAt: null,
      revealedAt: {
        not: null,
        lt: new Date(+now - (TAPS_WINDOW_MS - 24 * 3600 * 1000)),
        gt: new Date(+now - TAPS_WINDOW_MS),
      },
    },
  });
  for (const e of tapsClosing) {
    await db.event.update({
      where: { id: e.id },
      data: { tapsNudgedAt: now },
    });
    await emit({
      verb: "taps.closing",
      objectType: "event",
      objectId: e.id,
      eventId: e.id,
      meta: { slug: e.slug },
    });
  }

  // a week later, the agent asks the host to run it back
  const rematchDue = await db.event.findMany({
    where: {
      rematchNudgedAt: null,
      startsAt: { lt: new Date(+now - 7 * 24 * 3600 * 1000) },
    },
    include: { host: true, rsvps: true },
  });
  for (const e of rematchDue) {
    await db.event.update({
      where: { id: e.id },
      data: { rematchNudgedAt: now },
    });
    const through = e.rsvps.filter((r) => r.checkedInAt).length;
    const body = `that was ${through} through the door at "${e.title}". same time next month? one sentence and i'll print a fresh poster.`;
    // the nudge lands in the host's agent thread — replying re-creates the night
    await db.agentChat.create({
      data: { userId: e.hostId, role: "agent", body },
    });
    await sendHostWhatsApp(e.hostId, body);
  }

  // the proactive agent: read history, reach out first where a rhythm shows
  const { runProactive } = await import("./proactive");
  const suggestions = await runProactive();

  return {
    reminders: dueReminders.length,
    doorNudges: doorsSoon.length,
    reveals: revealed,
    tapsNudges: tapsClosing.length,
    rematchNudges: rematchDue.length,
    suggestions,
  };
}

/** Outbound to one host — no creds, no-op. */
async function sendHostWhatsApp(hostId: string, body: string) {
  const host = await db.user.findUnique({ where: { id: hostId } });
  if (!host) return;
  const { sendWhatsApp } = await import("./whatsapp");
  await sendWhatsApp(host.phone, body).catch(() => {});
}

// ---------- taps + double-consent connect ----------

export type TapKind = "network" | "crush" | "bff";

/** Vanity slugs are 3–100 chars: letters, digits, hyphens (incl. localized). */
const LINKEDIN_SLUG = /^[\p{L}\p{N}][\p{L}\p{N}-]{1,98}[\p{L}\p{N}]$/u;

/** Extract the profile slug from a url/handle, or null if it isn't one. */
const linkedinSlug = (s: string): string | null => {
  if (/\s/.test(s)) return null;
  if (/^https?:\/\//i.test(s) || /linkedin\.com\//i.test(s)) {
    let url: URL | null = null;
    try {
      url = new URL(
        /^https?:\/\//i.test(s) ? s : `https://${s.replace(/^\/\//, "")}`,
      );
    } catch {
      return null;
    }
    // only linkedin.com (any subdomain) and only /in/<slug> profile paths
    if (!/(^|\.)linkedin\.com$/i.test(url.hostname)) return null;
    const m = url.pathname.match(/^\/in\/([^/]+)\/?$/);
    if (!m) return null;
    try {
      s = decodeURIComponent(m[1]);
    } catch {
      return null;
    }
  } else {
    s = s.replace(/^in\//i, "");
  }
  return LINKEDIN_SLUG.test(s) ? s : null;
};

const normalizeLinkedin = (raw: string) => {
  const s = raw.trim().replace(/^@/, "");
  if (!s) return null;
  const slug = linkedinSlug(s);
  if (!slug)
    throw new Error(
      "that doesn't look like a linkedin profile ✶ paste your linkedin.com/in/… link",
    );
  return `https://www.linkedin.com/in/${encodeURIComponent(slug)}`;
};

export async function updateUserSettings(
  userId: string,
  patch: {
    showPhone?: boolean;
    networkOpen?: boolean;
    crushOpen?: boolean;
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
        ...(patch.crushOpen !== undefined ? { crushOpen: patch.crushOpen } : {}),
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
      ...(patch.crushOpen !== undefined ? { crushOpen: patch.crushOpen } : {}),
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

  // crushes are the one tap with a romantic opt-out — both ends must be open
  if (kind === "crush") {
    const [me, them] = await Promise.all([
      db.user.findUniqueOrThrow({ where: { id: fromId } }),
      db.user.findUniqueOrThrow({ where: { id: toId } }),
    ]);
    if (!me.crushOpen)
      throw new Error("you turned crushes off in settings");
    if (!them.crushOpen)
      throw new Error("they're not doing crushes ✶ bff is right there");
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
    // a mutual tap already IS two yeses — 💼 and 🫶 connect on the spot.
    // only 💘 keeps the agent's extra consent beat (romance + a number).
    const instant = kind !== "crush";
    const stamp = instant
      ? { aConsent: true, bConsent: true, connectedAt: new Date() }
      : {};
    const existing = await db.connection.findUnique({
      where: { eventId_aId_bId_kind: { eventId: event.id, aId, bId, kind } },
    });
    const conn = await db.connection.upsert({
      where: { eventId_aId_bId_kind: { eventId: event.id, aId, bId, kind } },
      update: existing?.connectedAt ? {} : stamp,
      create: { eventId: event.id, aId, bId, kind, ...stamp },
    });
    if (!existing?.connectedAt) {
      await emit({
        actorId: fromId,
        verb: instant ? "connection.made" : "connection.matched",
        objectType: "connection",
        objectId: instant ? conn.id : `${aId}~${bId}`,
        eventId: event.id,
        meta: { kind, aId, bId, slug: event.slug },
      });
    }
    if (instant) {
      const other = await db.user.findUniqueOrThrow({ where: { id: toId } });
      return {
        matched: true as const,
        connectionId: conn.id,
        connected: true as const,
        otherPhone: kind === "bff" ? other.phone : null,
        otherLinkedin: kind === "network" ? other.linkedin : null,
      };
    }
    return {
      matched: true as const,
      connectionId: conn.id,
      connected: false as const,
      otherPhone: null,
      otherLinkedin: null,
    };
  }
  return {
    matched: false as const,
    connectionId: null,
    connected: false as const,
    otherPhone: null,
    otherLinkedin: null,
  };
}

/** Founding numbers — a global member №, minted once in signup order and
 *  never re-issued. Early is provably early, forever. Lazily backfills
 *  anyone unnumbered (in createdAt order) the first time it's asked. */
export async function memberNumberFor(userId: string): Promise<number> {
  const me = await db.user.findUniqueOrThrow({ where: { id: userId } });
  if (me.memberNumber) return me.memberNumber;
  const unnumbered = await db.user.findMany({
    where: { memberNumber: null },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });
  const agg = await db.user.aggregate({ _max: { memberNumber: true } });
  let n = agg._max.memberNumber ?? 0;
  let mine = 0;
  for (const u of unnumbered) {
    n += 1;
    await db.user.update({ where: { id: u.id }, data: { memberNumber: n } });
    if (u.id === userId) mine = n;
  }
  return mine;
}

/** Take a tap back — the undo window right after a mis-tap. Only while it's
 *  still one-sided: a mutual tap already told the other person, so there's
 *  nothing left to unsay. */
export async function untap(
  eventSlug: string,
  fromId: string,
  toId: string,
  kind: TapKind,
) {
  const event = await db.event.findUnique({ where: { slug: eventSlug } });
  if (!event) throw new Error("no such event");
  const [aId, bId] = [fromId, toId].sort();
  const conn = await db.connection.findUnique({
    where: { eventId_aId_bId_kind: { eventId: event.id, aId, bId, kind } },
  });
  if (conn) throw new Error("too late — it's mutual, they already know");
  await db.tap.deleteMany({
    where: { eventId: event.id, fromId, toId, kind },
  });
  await emit({
    actorId: fromId,
    verb: "tap.undone",
    objectType: "tap",
    objectId: `${fromId}->${toId}`,
    eventId: event.id,
    meta: { kind },
  });
}

/** The profile's "happening now" strip — every time-based thing that's
 *  live for this user, most actionable first:
 *  tonight (doors) → asks waiting → taps open → albums developing. */
export type LiveItem =
  | { type: "tonight"; slug: string; title: string; startsAt: Date; checkedIn: boolean; tookShot: boolean }
  | { type: "ask"; slug: string; title: string; kind: string; otherName: string }
  | { type: "taps"; slug: string; title: string; tapsClose: Date; myTaps: number }
  | { type: "developing"; slug: string; title: string; developsAt: Date };

export async function liveNow(userId: string): Promise<LiveItem[]> {
  const now = Date.now();

  // one sweep: every night of mine that's recent enough to matter
  const events = await db.event.findMany({
    where: {
      canceledAt: null,
      startsAt: { gt: new Date(now - 5 * 24 * 3600 * 1000), lt: new Date(now + 12 * 3600 * 1000) },
      OR: [
        { hostId: userId },
        { rsvps: { some: { userId, status: "in" } } },
      ],
    },
    include: { rsvps: { where: { userId } } },
    orderBy: { startsAt: "desc" },
  });

  const tonight: LiveItem[] = [];
  const taps: LiveItem[] = [];
  const developing: LiveItem[] = [];

  const tapCounts = await db.tap.groupBy({
    by: ["eventId"],
    where: { fromId: userId, eventId: { in: events.map((e) => e.id) } },
    _count: true,
  });
  const myTaps = new Map(tapCounts.map((t) => [t.eventId, t._count]));

  for (const e of events) {
    const mine = e.rsvps[0];
    const isHost = e.hostId === userId;
    const doorsOpen = now >= +e.startsAt - DOORS_OPEN_BEFORE_MS;
    const doorsClosed = now > +e.startsAt + DOORS_CLOSE_AFTER_MS;

    if (!doorsClosed && !e.revealedAt) {
      // upcoming within 12h, or doors currently open
      tonight.push({
        type: "tonight",
        slug: e.slug,
        title: e.title,
        startsAt: e.startsAt,
        // hosts self-stamp with their shot, so the strip nudges them too —
        // but only once doors open, same moment a guest could be stamped
        checkedIn: isHost ? doorsOpen : !!mine?.checkedInAt,
        tookShot: !!mine?.shotData,
      });
    } else if (e.revealedAt && now < +e.revealedAt + TAPS_WINDOW_MS) {
      if (isHost || mine?.checkedInAt)
        taps.push({
          type: "taps",
          slug: e.slug,
          title: e.title,
          tapsClose: new Date(+e.revealedAt + TAPS_WINDOW_MS),
          myTaps: myTaps.get(e.id) ?? 0,
        });
    } else if (!e.revealedAt && doorsClosed) {
      if (isHost || mine?.checkedInAt)
        developing.push({
          type: "developing",
          slug: e.slug,
          title: e.title,
          developsAt: developAt(e.startsAt),
        });
    }
  }

  // asks waiting on my yes — the most perishable thing on the page
  const openAsks = await db.connection.findMany({
    where: {
      connectedAt: null,
      OR: [
        { aId: userId, aConsent: null },
        { bId: userId, bConsent: null },
      ],
    },
    include: { event: { select: { slug: true, title: true } } },
    orderBy: { createdAt: "desc" },
  });
  // drop asks the other side already declined — nothing left to answer into
  const answerable = openAsks.filter((c) =>
    (c.aId === userId ? c.bConsent : c.aConsent) !== false,
  );
  const askOtherIds = answerable.map((c) => (c.aId === userId ? c.bId : c.aId));
  const askUsers = new Map(
    (await db.user.findMany({ where: { id: { in: askOtherIds } } })).map(
      (u) => [u.id, u],
    ),
  );
  const asks: LiveItem[] = answerable.map((c) => ({
    type: "ask",
    slug: c.event.slug,
    title: c.event.title,
    kind: c.kind,
    otherName: askUsers.get(c.aId === userId ? c.bId : c.aId)?.name ?? "someone",
  }));

  return [...tonight, ...asks, ...taps, ...developing].slice(0, 5);
}

/** The agent's private consent ask: nothing is shared without two yeses. */
export async function answerConsent(
  connectionId: string,
  userId: string,
  yes: boolean,
) {
  const c = await db.connection.findUnique({
    where: { id: connectionId },
    include: { event: { select: { slug: true } } },
  });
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
      actorId: userId,
      verb: "connection.made",
      objectType: "connection",
      objectId: c.id,
      eventId: c.eventId,
      meta: { kind: c.kind, aId: c.aId, bId: c.bId, slug: c.event.slug },
    });
  }

  // both said yes → hand this consenter the other side's contact right away
  if (updated.connectedAt) {
    const otherId = userId === c.aId ? c.bId : c.aId;
    const other = await db.user.findUniqueOrThrow({ where: { id: otherId } });
    return {
      connected: true as const,
      otherPhone: c.kind === "network" ? null : other.phone,
      otherLinkedin: c.kind === "network" ? other.linkedin : null,
    };
  }
  return { connected: false as const, otherPhone: null, otherLinkedin: null };
}

/** Everything the reveal page needs for one viewer: shots, my taps,
 *  my matches (with consent state), and connected numbers.
 *  Went = stamped — RSVP alone does not unlock the album. */
/** The host's browser renders the true poster; we keep that capture and
 *  serve it as the link preview — what you made is what they see. */
export async function savePosterCard(hostId: string, slug: string, dataUrl: string) {
  const event = await db.event.findUnique({ where: { slug } });
  if (!event) throw new Error("no such event");
  if (event.hostId !== hostId) throw new Error("host only");
  if (!dataUrl.startsWith("data:image/")) throw new Error("bad capture");
  if (dataUrl.length > 4_000_000) throw new Error("capture too large");
  const { saveMedia } = await import("./storage");
  const ref = await saveMedia("cards", event.id, dataUrl);
  return db.event.update({ where: { id: event.id }, data: { posterCardRef: ref } });
}

/** Host's own artwork instead of the drawn poster. The route sniffed the
 *  bytes; this only gates ownership and stores the file. */
export async function saveCustomPoster(hostId: string, slug: string, dataUrl: string) {
  const event = await db.event.findUnique({ where: { slug } });
  if (!event) throw new Error("no such event");
  if (event.hostId !== hostId) throw new Error("host only");
  const { saveMedia } = await import("./storage");
  const ref = await saveMedia("posters", event.id, dataUrl);
  return db.event.update({
    where: { id: event.id },
    data: { customPosterRef: ref },
  });
}

/** The host's ~8s voice-note cover — "hey, come friday, bring nothing."
 *  Warmer than any graphic; plays right on the invite. */
export async function saveVoiceNote(hostId: string, slug: string, dataUrl: string) {
  const event = await db.event.findUnique({ where: { slug } });
  if (!event) throw new Error("no such event");
  if (event.hostId !== hostId) throw new Error("host only");
  if (!dataUrl.startsWith("data:audio/")) throw new Error("bad recording");
  if (dataUrl.length > 1_500_000) throw new Error("keep it under ~10 seconds");
  const { saveMedia } = await import("./storage");
  const ref = await saveMedia("voices", event.id, dataUrl);
  return db.event.update({ where: { id: event.id }, data: { voiceNoteRef: ref } });
}

/** Tape a host photo into the collage — up to 3, torn + taped like the
 *  scrapbook refs. THE gen-z move: your actual faces, not clip art. */
export async function addCollagePhoto(hostId: string, slug: string, dataUrl: string) {
  const event = await db.event.findUnique({ where: { slug } });
  if (!event) throw new Error("no such event");
  if (event.hostId !== hostId) throw new Error("host only");
  if (!dataUrl.startsWith("data:image/")) throw new Error("bad image");
  const photos: string[] = JSON.parse(event.collagePhotos ?? "[]");
  if (photos.length >= 3) throw new Error("three photos max — it's a collage, not a camera roll");
  const { saveMedia } = await import("./storage");
  const ref = await saveMedia("collage", `${event.id}-${photos.length}-${Date.now()}`, dataUrl);
  photos.push(ref);
  return db.event.update({
    where: { id: event.id },
    data: { collagePhotos: JSON.stringify(photos) },
  });
}

/** Peel all the photos off. */
export async function clearCollagePhotos(hostId: string, slug: string) {
  const event = await db.event.findUnique({ where: { slug } });
  if (!event) throw new Error("no such event");
  if (event.hostId !== hostId) throw new Error("host only");
  return db.event.update({
    where: { id: event.id },
    data: { collagePhotos: null },
  });
}

/** Take the voice note down. */
export async function clearVoiceNote(hostId: string, slug: string) {
  const event = await db.event.findUnique({ where: { slug } });
  if (!event) throw new Error("no such event");
  if (event.hostId !== hostId) throw new Error("host only");
  return db.event.update({ where: { id: event.id }, data: { voiceNoteRef: null } });
}

/** Host opt-in: print the address on the public flyer (default: ticket-only). */
export async function setPosterAddress(hostId: string, slug: string, show: boolean) {
  const event = await db.event.findUnique({ where: { slug } });
  if (!event) throw new Error("no such event");
  if (event.hostId !== hostId) throw new Error("host only");
  return db.event.update({
    where: { id: event.id },
    data: { addressOnPoster: show },
  });
}

/** Take the upload down — back to the drawn poster. */
export async function clearCustomPoster(hostId: string, slug: string) {
  const event = await db.event.findUnique({ where: { slug } });
  if (!event) throw new Error("no such event");
  if (event.hostId !== hostId) throw new Error("host only");
  return db.event.update({
    where: { id: event.id },
    data: { customPosterRef: null },
  });
}

/** One handwritten line on your polaroid ✶ revealed with the album. */
export async function addShotNote(eventSlug: string, userId: string, note: string) {
  const event = await db.event.findUnique({ where: { slug: eventSlug } });
  if (!event) throw new Error("no such event");
  if (event.revealedAt) throw new Error("the album already developed");
  const r = await db.rsvp.findUnique({
    where: { eventId_userId: { eventId: event.id, userId } },
  });
  if (!r?.shotData) throw new Error("take your one shot first");
  if (r.shotNote) throw new Error("you already signed it");
  const clean = note.trim().toLowerCase().slice(0, 48);
  if (!clean) throw new Error("write something small");
  return db.rsvp.update({ where: { id: r.id }, data: { shotNote: clean } });
}

/** The host's one broadcast ♥ ✶ stamped in the album footer + group chat. */
export async function hostToast(hostId: string, eventSlug: string, body: string) {
  const event = await db.event.findUnique({ where: { slug: eventSlug } });
  if (!event) throw new Error("no such event");
  if (event.hostId !== hostId) throw new Error("the toast is the host's");
  if (!event.revealedAt) throw new Error("toast lands with the album");
  const existing = await db.chatMessage.findFirst({
    where: { eventId: event.id, kind: "toast" },
  });
  if (existing) throw new Error("one toast — you already raised it");
  const clean = body.trim().toLowerCase().slice(0, 120);
  if (!clean) throw new Error("say something warm");
  return db.chatMessage.create({
    data: { eventId: event.id, userId: hostId, body: clean, kind: "toast" },
  });
}

/** This viewer's mutual matches for one event, with consent state and
 *  contacts (only once both said yes). Safe to poll — it's viewer-scoped. */
export async function matchesFor(eventId: string, userId: string) {
  const matches = await db.connection.findMany({
    where: { eventId, OR: [{ aId: userId }, { bId: userId }] },
  });
  const otherIds = matches.map((m) => (m.aId === userId ? m.bId : m.aId));
  const others = await db.user.findMany({ where: { id: { in: otherIds } } });
  const users = new Map(others.map((u) => [u.id, u]));

  return matches.map((m) => {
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
        m.connectedAt && m.kind === "network" ? other?.linkedin ?? null : null,
      myConsent,
      theirConsent,
      connected: !!m.connectedAt,
    };
  });
}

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
      // always a route ref, never inline — legacy base64 shots would
      // otherwise ship megabytes inside the page payload
      shotData: `/api/shot/${r.id}`,
      shotNote: r.shotNote,
      shotAt: r.shotAt,
      crushOpen: r.user.crushOpen, // the 💘 button hides on opted-out prints
    }));

  const myTaps = await db.tap.findMany({
    where: { eventId: event.id, fromId: userId },
  });

  return {
    event,
    shots,
    myTaps,
    tapsClose: new Date(+event.revealedAt + TAPS_WINDOW_MS),
    matches: await matchesFor(event.id, userId),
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
    shotData: `/api/shot/${r.id}`,
    selfieData: r.selfieData ? `/api/shot/${r.id}?selfie=1` : null,
  }));
}

/** Can this viewer see a specific shot? Owner always; others only if they
 *  also went (stamped check-in) that night. Host of the event always can. */
export async function canViewShot(viewerId: string | null, rsvpId: string) {
  const r = await db.rsvp.findUnique({
    where: { id: rsvpId },
    include: { event: { select: { hostId: true, revealedAt: true } } },
  });
  if (!r?.shotData || !r.event.revealedAt) return false;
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
    where: {
      userId: profileUserId,
      shotData: { not: null },
      event: { revealedAt: { not: null } },
    },
    include: { event: true },
    orderBy: { shotAt: "desc" },
  });
  const visible = [];
  for (const r of rows) {
    if (await canViewShot(viewerId, r.id)) {
      visible.push({
        rsvpId: r.id,
        eventId: r.eventId,
        eventTitle: r.event.title,
        shotAt: r.shotAt,
        shotData: `/api/shot/${r.id}`,
        selfieData: r.selfieData ? `/api/shot/${r.id}?selfie=1` : null,
      });
    }
  }
  return visible;
}

/** Shots taken but not yet developed — they exist, they're just in the
 *  darkroom until the reveal. Counted so the roll never looks like it
 *  lost frames. */
export async function developingShotCount(userId: string) {
  return db.rsvp.count({
    where: {
      userId,
      shotData: { not: null },
      event: { revealedAt: null },
    },
  });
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
  if (!r || r.userId !== userId || !r.event.revealedAt) return null;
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
    const current = await db.rsvp.findUnique({
      where: { id: user.avatarRsvpId },
      include: { event: { select: { revealedAt: true } } },
    });
    if (
      current &&
      current.userId === userId &&
      current.event.revealedAt &&
      (current.selfieData || current.shotData)
    ) {
      return current;
    }
  }

  const latest = await db.rsvp.findFirst({
    where: {
      userId,
      shotData: { not: null },
      event: { revealedAt: { not: null } },
    },
    orderBy: { shotAt: "desc" },
  });
  if (!latest) return null;

  await db.user.update({
    where: { id: userId },
    data: { avatarRsvpId: latest.id, avatarPinned: false },
  });
  return latest;
}

/** The chosen face's file vanished (moved disks, lost volume): walk back
 *  through their shots until one still reads, unpin, repoint. */
export async function repairAvatar(userId: string) {
  const { readMedia } = await import("./storage");
  const shots = await db.rsvp.findMany({
    where: {
      userId,
      shotData: { not: null },
      event: { revealedAt: { not: null } },
    },
    orderBy: { shotAt: "desc" },
  });
  for (const r of shots) {
    try {
      await readMedia(r.selfieData ?? r.shotData!);
      await db.user.update({
        where: { id: userId },
        data: { avatarRsvpId: r.id, avatarPinned: false },
      });
      return r;
    } catch {
      // that one's gone too — keep walking back
    }
  }
  // nothing readable left: back to the doodle, cleanly
  await db.user.update({
    where: { id: userId },
    data: { avatarRsvpId: null, avatarPinned: false },
  });
  return null;
}

/** Wear a specific one shot as your face (pins it); null returns to
 *  the default — always the latest one shot. */
export async function setAvatar(userId: string, rsvpId: string | null) {
  if (rsvpId) {
    const r = await db.rsvp.findUnique({
      where: { id: rsvpId },
      include: { event: { select: { revealedAt: true } } },
    });
    if (
      !r ||
      r.userId !== userId ||
      !r.event.revealedAt ||
      !(r.selfieData || r.shotData)
    )
      throw new Error("that shot isn't yours to wear");
  }
  const user = await db.user.update({
    where: { id: userId },
    data: { avatarRsvpId: rsvpId, avatarPinned: !!rsvpId },
  });
  if (!rsvpId) await ensureAvatar(userId); // default = latest shot, now
  return user;
}

/** Remint once if the handle is long, dotted, or otherwise illegal. */
export async function remintUsernameIfNeeded(userId: string) {
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user || !needsRemint(user.name)) return user;
  const name = await uniqueFromHint(stemFromLegacy(user.name), userId);
  return db.user.update({ where: { id: userId }, data: { name } });
}

/** Everyone in someone's cast — names only, for public profiles. */
export async function publicCast(userId: string) {
  // the cast is the PUBLIC graph: crush connections never appear here —
  // the romantic edge belongs to the two people, full stop.
  const rows = await db.connection.findMany({
    where: {
      connectedAt: { not: null },
      kind: { not: "crush" },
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
      name: other?.name ?? "someone",
      kind: c.kind,
      // an unlisted/private title on a public profile is a leak — the
      // connection shows, the where stays theirs
      eventTitle: c.event.visibility === "open" ? c.event.title : null,
      connectedAt: c.connectedAt!,
    };
  });
}

export type PublicNight = {
  slug: string;
  title: string;
  startsAt: Date;
  guestNumber: number | null;
  status: string;
  checkedIn: boolean;
  hosting: boolean;
  revealed: boolean;
  shared: boolean;
};

/** A guest-visible profile — nights, cast, stats. Viewer must be signed in. */
export async function publicProfile(username: string, viewerId: string) {
  const user = await db.user.findUnique({ where: { name: username } });
  if (!user) return null;
  if (user.id === viewerId) return { self: true as const };

  const [guestRsvps, hostedEvents, connections, shots, face, viewerRsvps, link] =
    await Promise.all([
      db.rsvp.findMany({
        where: { userId: user.id, status: { not: "not_perceived" } },
        include: {
          event: {
            select: {
              id: true,
              slug: true,
              title: true,
              startsAt: true,
              revealedAt: true,
              hostId: true,
              visibility: true,
            },
          },
        },
        orderBy: { event: { startsAt: "desc" } },
      }),
      db.event.findMany({
        where: { hostId: user.id },
        orderBy: { startsAt: "desc" },
      }),
      publicCast(user.id),
      visibleShots(user.id, viewerId),
      userFace(user.id),
      db.rsvp.findMany({
        where: { userId: viewerId, status: { not: "not_perceived" } },
        select: { eventId: true },
      }),
      db.connection.findFirst({
        where: {
          connectedAt: { not: null },
          OR: [
            { aId: user.id, bId: viewerId },
            { aId: viewerId, bId: user.id },
          ],
        },
      }),
    ]);

  const viewerEventIds = new Set(viewerRsvps.map((r) => r.eventId));
  const nights = new Map<string, PublicNight>();
  // the stat counts every hang; the LIST only shows nights the viewer may
  // know exist — open ones, or ones you were both at. an unlisted slug on
  // a stranger's profile is a door key left in the lock.
  let totalNights = hostedEvents.length;

  for (const e of hostedEvents) {
    if (e.visibility !== "open" && !viewerEventIds.has(e.id)) continue;
    nights.set(e.id, {
      slug: e.slug,
      title: e.title,
      startsAt: e.startsAt,
      guestNumber: null,
      status: "hosting",
      checkedIn: false,
      hosting: true,
      revealed: !!e.revealedAt,
      shared: viewerEventIds.has(e.id),
    });
  }

  for (const r of guestRsvps) {
    if (r.event.hostId === user.id) continue;
    totalNights += 1;
    if (r.event.visibility !== "open" && !viewerEventIds.has(r.event.id))
      continue;
    nights.set(r.event.id, {
      slug: r.event.slug,
      title: r.event.title,
      startsAt: r.event.startsAt,
      guestNumber: r.guestNumber,
      status: r.status,
      checkedIn: !!r.checkedInAt,
      hosting: false,
      revealed: !!r.event.revealedAt,
      shared: viewerEventIds.has(r.event.id),
    });
  }

  const nightList = [...nights.values()].sort(
    (a, b) => +b.startsAt - +a.startsAt,
  );

  return {
    self: false as const,
    user: {
      id: user.id,
      name: user.name,
      createdAt: user.createdAt,
      showPhone: user.showPhone,
      phone: user.phone,
      linkedin: user.linkedin,
      networkOpen: user.networkOpen,
    },
    nights: nightList,
    connections,
    shotCount: shots.length,
    face,
    isConnected: !!link,
    connectionKind: link?.kind ?? null,
    stats: {
      nights: totalNights,
      hosted: hostedEvents.length,
      shots: shots.length,
      people: connections.length,
    },
  };
}

/** Everyone this user matched with, newest first — connected people plus
 *  still-pending mutuals (💘 awaiting a yes), so a match is never invisible.
 *  Declined matches stay buried. */
export async function myConnections(userId: string) {
  const all = await db.connection.findMany({
    where: { OR: [{ aId: userId }, { bId: userId }] },
    include: { event: true },
    orderBy: { createdAt: "desc" },
  });
  const rows = all
    .filter(
      (c) => c.connectedAt || (c.aConsent !== false && c.bConsent !== false),
    )
    .sort((a, b) => +(b.connectedAt ?? b.createdAt) - +(a.connectedAt ?? a.createdAt));
  const otherIds = rows.map((c) => (c.aId === userId ? c.bId : c.aId));
  const others = await db.user.findMany({ where: { id: { in: otherIds } } });
  const byId = new Map(others.map((u) => [u.id, u]));

  // met-again depth: distinct nights BOTH of you were stamped through the door
  const myNights = await db.rsvp.findMany({
    where: { userId, checkedInAt: { not: null } },
    select: { eventId: true },
  });
  const myEventIds = myNights.map((r) => r.eventId);
  const shared = otherIds.length
    ? await db.rsvp.groupBy({
        by: ["userId"],
        where: {
          userId: { in: otherIds },
          eventId: { in: myEventIds },
          checkedInAt: { not: null },
        },
        _count: { eventId: true },
      })
    : [];
  const nightsWith = new Map(shared.map((g) => [g.userId, g._count.eventId]));

  return rows.map((c) => {
    const otherId = c.aId === userId ? c.bId : c.aId;
    const other = byId.get(otherId);
    const connected = !!c.connectedAt;
    const myConsent = c.aId === userId ? c.aConsent : c.bConsent;
    return {
      id: c.id,
      kind: c.kind,
      otherId,
      hasAvatar: !!other?.avatarRsvpId,
      name: other?.name ?? "someone",
      // contact only travels once the connection is real
      phone: connected && c.kind !== "network" ? other?.phone ?? null : null,
      linkedin: connected && c.kind === "network" ? other?.linkedin ?? null : null,
      eventTitle: c.event.title,
      eventSlug: c.event.slug,
      // when you met — buckets the cast into seasons on the profile
      eventAt: c.event.startsAt,
      connectedAt: c.connectedAt ?? c.createdAt,
      pending: !connected,
      awaitingMe: !connected && myConsent === null,
      nightsTogether: nightsWith.get(otherId) ?? 1,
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

// ---------- account data rights (GDPR/CCPA) ----------

/** Everything we hold on a user, as one JSON-able object — the "export my
 *  data" right, and what the privacy policy promises. */
export async function exportUserData(userId: string) {
  const [user, hosted, rsvps, agentChats, tapsFrom, connections] =
    await Promise.all([
      db.user.findUnique({ where: { id: userId } }),
      db.event.findMany({ where: { hostId: userId } }),
      db.rsvp.findMany({
        where: { userId },
        include: { event: { select: { slug: true, title: true } } },
      }),
      db.agentChat.findMany({ where: { userId }, orderBy: { createdAt: "asc" } }),
      db.tap.findMany({ where: { fromId: userId } }),
      db.connection.findMany({
        where: { OR: [{ aId: userId }, { bId: userId }] },
      }),
    ]);
  return {
    exportedAt: new Date().toISOString(),
    user,
    eventsHosted: hosted,
    rsvps,
    agentChats,
    tapsSent: tapsFrom,
    connections,
  };
}

/** Delete a user and everything attributable to them — hosted events and all
 *  their dependent rows, plus the user's own rows across other events, plus
 *  stored photos. Best-effort on media (a missing file must not block the
 *  legal deletion of the row). */
export async function deleteAccount(userId: string) {
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) return;

  const hosted = await db.event.findMany({
    where: { hostId: userId },
    select: { id: true },
  });
  const eventIds = hosted.map((e) => e.id);

  // photos to unlink from storage (this user's shots + all shots on the
  // events they hosted, which are about to be deleted)
  const shots = await db.rsvp.findMany({
    where: {
      OR: [{ userId }, ...(eventIds.length ? [{ eventId: { in: eventIds } }] : [])],
      shotData: { not: null },
    },
    select: { shotData: true, selfieData: true },
  });

  await db.$transaction([
    // rows on the user's hosted events
    ...(eventIds.length
      ? [
          db.chatReaction.deleteMany({
            where: { message: { eventId: { in: eventIds } } },
          }),
          db.chatMessage.deleteMany({ where: { eventId: { in: eventIds } } }),
          db.tap.deleteMany({ where: { eventId: { in: eventIds } } }),
          db.connection.deleteMany({ where: { eventId: { in: eventIds } } }),
          db.inviteRedemption.deleteMany({
            where: { invite: { eventId: { in: eventIds } } },
          }),
          db.invite.deleteMany({ where: { eventId: { in: eventIds } } }),
          db.rsvp.deleteMany({ where: { eventId: { in: eventIds } } }),
          db.activityLog.deleteMany({ where: { eventId: { in: eventIds } } }),
          db.event.deleteMany({ where: { id: { in: eventIds } } }),
        ]
      : []),
    // the user's own rows elsewhere
    db.chatReaction.deleteMany({ where: { userId } }),
    db.chatMessage.deleteMany({ where: { userId } }),
    db.tap.deleteMany({ where: { OR: [{ fromId: userId }, { toId: userId }] } }),
    db.connection.deleteMany({
      where: { OR: [{ aId: userId }, { bId: userId }] },
    }),
    db.inviteRedemption.deleteMany({ where: { userId } }),
    db.rsvp.deleteMany({ where: { userId } }),
    db.agentChat.deleteMany({ where: { userId } }),
    db.roll.deleteMany({ where: { userId } }),
    db.pushSubscription.deleteMany({ where: { userId } }),
    db.activityLog.deleteMany({ where: { actorId: userId } }),
    db.otpCode.deleteMany({ where: { phone: user.phone } }),
    db.user.delete({ where: { id: userId } }),
  ]);

  // unlink media outside the transaction (filesystem, best-effort)
  const { deleteMedia } = await import("./storage");
  for (const s of shots) {
    if (s.shotData) await deleteMedia(s.shotData).catch(() => {});
    if (s.selfieData) await deleteMedia(s.selfieData).catch(() => {});
  }
}

// ---------- durable agent budget ----------

/** Per-user daily agent-call budget, persisted so it survives deploys and
 *  works across instances (the in-memory limiter can't). Throws when spent. */
export async function chargeAgentCall(userId: string, dailyMax = 60) {
  const day = new Date().toISOString().slice(0, 10);
  const key = `${userId}:${day}`;
  const row = await db.agentUsage.upsert({
    where: { key },
    create: { key, count: 1 },
    update: { count: { increment: 1 } },
  });
  if (row.count > dailyMax) {
    throw new Error(
      "you've hit today's plan-making limit ✶ back tomorrow, or text the host directly.",
    );
  }
}

// ---------- push subscriptions ----------

export async function savePushSubscription(
  userId: string,
  sub: { endpoint: string; keys: { p256dh: string; auth: string } },
) {
  const { saveSubscription } = await import("./push");
  await saveSubscription(userId, sub);
}

export async function dropPushSubscription(endpoint: string) {
  const { removeSubscription } = await import("./push");
  await removeSubscription(endpoint);
}
