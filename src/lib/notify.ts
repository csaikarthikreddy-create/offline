import { db } from "./db";
import type { DomainEvent } from "./events";
import { appOrigin, sendWhatsApp } from "./whatsapp";
import { recordDelivery } from "./delivery";

/** Notifications module — isolated on purpose.
 *  Triggers map domain events → notification intents; adapters deliver them.
 *  Adapters: inAppChat (the agent speaks in the event group chat) and
 *  whatsapp (outbound blast via the Business API — silently skipped without
 *  credentials). Push later = one more adapter here, zero changes anywhere. */

type Audience = "checked-in" | "going" | "host";

interface Intent {
  eventId: string;
  body: string;
  kind?: string;
  /** who gets it OUTSIDE the group chat; omit = in-app only */
  blast?: Audience;
  /** appended to the whatsapp text as an absolute link, e.g. "/e/slug/reveal" */
  path?: string;
}

type Adapter = (intent: Intent) => Promise<void>;

const inAppChat: Adapter = async ({ eventId, body, kind }) => {
  await db.chatMessage.create({
    data: { eventId, userId: null, body, kind: kind ?? "system" },
  });
  await recordDelivery({
    channel: "inapp",
    status: "sent",
    target: `chat:${eventId}`,
    kind,
    eventId,
  });
};

const appUrl = () => appOrigin() || "http://localhost:3000";

/** Resolve an intent's blast audience to the rsvp rows it targets. */
async function audienceRsvps(eventId: string, blast: Audience) {
  const event = await db.event.findUnique({
    where: { id: eventId },
    include: { host: true, rsvps: { include: { user: true } } },
  });
  if (!event) return null;
  if (blast === "host")
    return { host: event.host, rows: [] as typeof event.rsvps };
  const rows = event.rsvps.filter((r) =>
    blast === "checked-in" ? !!r.checkedInAt : r.status === "in",
  );
  return { host: null, rows };
}

/** Outbound WhatsApp to the intent's audience. No creds → no-op per send. */
const whatsapp: Adapter = async ({ eventId, body, blast, path, kind }) => {
  if (!blast) return;
  const aud = await audienceRsvps(eventId, blast);
  if (!aud) return;

  const phones = aud.host ? [aud.host.phone] : aud.rows.map((r) => r.user.phone);
  const link = path ? `${appUrl()}${path}` : null;
  const text = link ? `${body}\n${link}` : body;

  const results = await Promise.allSettled(
    phones.map((p) => sendWhatsApp(p, text)),
  );
  await Promise.all(
    results.map((r, i) =>
      recordDelivery({
        channel: "whatsapp",
        status: r.status === "fulfilled" ? "sent" : "failed",
        target: phones[i],
        kind,
        eventId,
        error: r.status === "rejected" ? String(r.reason) : null,
      }),
    ),
  );
};

/** Web push to the same audience. Silent no-op without VAPID keys. */
const push: Adapter = async ({ eventId, body, blast, path, kind }) => {
  if (!blast) return;
  const aud = await audienceRsvps(eventId, blast);
  if (!aud) return;

  const userIds = aud.host
    ? [aud.host.id]
    : aud.rows.map((r) => r.userId);
  const payload = {
    title: "offline",
    body,
    url: path ? `${appUrl()}${path}` : "/",
  };
  const { sendPushToUser } = await import("./push");
  const outcomes = await Promise.all(
    userIds.map((uid) => sendPushToUser(uid, payload)),
  );
  const sent = outcomes.reduce((n, o) => n + o.sent, 0);
  if (sent > 0)
    await recordDelivery({
      channel: "push",
      status: "sent",
      kind,
      eventId,
      target: `${sent} device(s)`,
    });
};

const adapters: Adapter[] = [inAppChat, whatsapp, push];

const deliver = async (intent: Intent, via: Adapter[] = adapters) => {
  for (const a of via) await a(intent);
};

const pad = (n: number) => String(n).padStart(3, "0");

/** Trigger rules. Each rule: match a verb, produce an intent (or nothing). */
export async function notify(e: DomainEvent) {
  if (!e.eventId) return;

  if (e.verb === "rsvp.created" && e.meta?.status === "in") {
    // the room hears every yes in the chat. the host's phone only buzzes
    // per-yes on intimate ones; big rooms get milestones — first yes,
    // half full, one left, full — so 150 rsvps ≠ 150 whatsapps.
    const n = Number(e.meta?.guestNumber ?? 0);
    const cap =
      (
        await db.event.findUnique({
          where: { id: e.eventId },
          select: { capacity: true },
        })
      )?.capacity ?? 0;
    const milestones = new Set([1, Math.ceil(cap / 2), cap - 1, cap]);
    const buzz = cap <= 12 || milestones.has(n);
    const beat =
      n === cap
        ? " that's a full house ♥"
        : n === cap - 1
          ? " one spot left."
          : n === Math.ceil(cap / 2) && cap > 12
            ? ` half full — ${n}/${cap}.`
            : "";
    await deliver({
      eventId: e.eventId,
      body: `№ ${pad(n)} locked in ✶ ${e.meta?.name} is coming.${beat}`,
      ...(buzz ? { blast: "host" as const, path: `/e/${e.meta?.slug ?? ""}` } : {}),
    });
  }

  if (e.verb === "guest.checked_in") {
    await deliver({
      eventId: e.eventId,
      body: `${e.meta?.name} is here. one shot loaded.`,
    });
  }

  if (e.verb === "reveal.published") {
    const body = `it developed → everyone's one shot is up. tap 💼💘🫶 on the people you met — it's double-blind, so one-sided taps stay secret. mutual? i text you both. 3 days, then it's just an album.`;
    const path = `/e/${e.meta?.slug ?? ""}/reveal`;
    // group chat gets the announcement…
    await deliver({ eventId: e.eventId, body, kind: "system" }, [inAppChat]);
    // …and each person's phone gets THEIR OWN print attached — the
    // "wait, what app is this" message their group chat sees.
    const event = await db.event.findUnique({
      where: { id: e.eventId },
      include: { rsvps: { include: { user: true } } },
    });
    if (!event) return;
    const text = `${body}\n${appUrl()}${path}`;
    const { sendWhatsAppImage } = await import("./whatsapp");
    const { shotLinkToken } = await import("./shot-link");
    await Promise.allSettled(
      event.rsvps
        .filter((r) => r.checkedInAt && r.user.phone)
        .map(async (r) => {
          if (r.shotData) {
            const img = `${appUrl()}/api/shot/${r.id}?t=${shotLinkToken(r.id)}`;
            const ok = await sendWhatsAppImage(r.user.phone, img, text).catch(
              () => false,
            );
            if (ok) return;
          }
          await sendWhatsApp(r.user.phone, text);
        }),
    );
  }

  if (e.verb === "event.starting_soon") {
    await deliver({
      eventId: e.eventId,
      body: `one hour to go ✶ doors are open. the address and your way in are on the page.`,
      kind: "reminder",
      blast: "going",
      path: `/e/${e.meta?.slug ?? ""}`,
    });
  }

  if (e.verb === "taps.closing") {
    await deliver({
      eventId: e.eventId,
      body: `taps close tomorrow. last chance to shoot your shot.`,
      blast: "checked-in",
      path: `/e/${e.meta?.slug ?? ""}/reveal`,
    });
  }

  if (e.verb === "rsvp.promoted") {
    await deliver({
      eventId: e.eventId,
      body: `off the bench ✶ № ${pad(Number(e.meta?.guestNumber ?? 0))} ${e.meta?.name} is in.`,
    });
  }

  if (e.verb === "event.canceled") {
    await deliver({
      eventId: e.eventId,
      body: `the host called it off${e.meta?.reason ? ` ✶ ${e.meta.reason}` : ""}. rain check.`,
      blast: "going",
      path: `/e/${e.meta?.slug ?? ""}`,
    });
  }

  if (e.verb === "event.rescheduled") {
    const when = e.meta?.startsAt
      ? new Date(String(e.meta.startsAt))
          .toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })
          .toLowerCase()
      : "a new time";
    await deliver({
      eventId: e.eventId,
      body: `new time: ${when}. same plan, different clock.`,
      blast: "going",
      path: `/e/${e.meta?.slug ?? ""}`,
    });
  }

  // matches are private — never the group chat. whatsapp goes to BOTH
  // sides (the on-page toast is gone in seconds; the text is the record),
  // each message naming the other person.
  if (e.verb === "connection.matched" || e.verb === "connection.made") {
    const { aId, bId, kind, slug } = (e.meta ?? {}) as Record<string, string>;
    if (!aId || !bId) return;
    const [a, b] = await Promise.all([
      db.user.findUnique({ where: { id: aId } }),
      db.user.findUnique({ where: { id: bId } }),
    ]);
    if (!a || !b) return;
    const link = `${appUrl()}/e/${slug}/reveal`;
    const text = (otherName: string) =>
      e.verb === "connection.matched"
        ? `♥ it's mutual — you and @${otherName} both tapped ${kind}. answer the private ask on the reveal page.\n${link}`
        : `connected ♥ you and @${otherName} matched on ${kind}. ${
            kind === "network" ? "their linkedin" : "their number"
          } is in the connected list.\n${link}`;
    await Promise.allSettled([
      ...(a.phone ? [sendWhatsApp(a.phone, text(b.name))] : []),
      ...(b.phone ? [sendWhatsApp(b.phone, text(a.name))] : []),
    ]);
    return;
  }

  // the reminder already speaks in the group chat (sendDayOfReminder) —
  // this rule only carries it outward
  if (e.verb === "reminder.sent") {
    await deliver(
      {
        eventId: e.eventId,
        body: `today's the day ✶ ${e.meta?.title ?? "see you there"}. still in? tap yes on the page.`,
        blast: "going",
        path: `/e/${e.meta?.slug ?? ""}`,
      },
      [whatsapp],
    );
  }
}
