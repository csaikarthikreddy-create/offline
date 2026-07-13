import { db } from "./db";
import type { DomainEvent } from "./events";
import { appOrigin, sendWhatsApp } from "./whatsapp";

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
};

const appUrl = () => appOrigin() || "http://localhost:3000";

/** Outbound WhatsApp to the intent's audience. No creds → no-op per send. */
const whatsapp: Adapter = async ({ eventId, body, blast, path }) => {
  if (!blast) return;
  const event = await db.event.findUnique({
    where: { id: eventId },
    include: { host: true, rsvps: { include: { user: true } } },
  });
  if (!event) return;

  const phones =
    blast === "host"
      ? [event.host.phone]
      : event.rsvps
          .filter((r) =>
            blast === "checked-in" ? !!r.checkedInAt : r.status === "in",
          )
          .map((r) => r.user.phone);

  const link = path ? `${appUrl()}${path}` : null;
  const text = link ? `${body}\n${link}` : body;
  await Promise.allSettled(phones.map((p) => sendWhatsApp(p, text)));
};

const adapters: Adapter[] = [inAppChat, whatsapp];

const deliver = async (intent: Intent, via: Adapter[] = adapters) => {
  for (const a of via) await a(intent);
};

const pad = (n: number) => String(n).padStart(3, "0");

/** Trigger rules. Each rule: match a verb, produce an intent (or nothing). */
export async function notify(e: DomainEvent) {
  if (!e.eventId) return;

  if (e.verb === "rsvp.created" && e.meta?.status === "in") {
    await deliver({
      eventId: e.eventId,
      body: `№ ${pad(Number(e.meta?.guestNumber ?? 0))} locked in ✶ ${e.meta?.name} is coming.`,
    });
  }

  if (e.verb === "guest.checked_in") {
    await deliver({
      eventId: e.eventId,
      body: `${e.meta?.name} is here. one shot loaded.`,
    });
  }

  if (e.verb === "reveal.published") {
    await deliver({
      eventId: e.eventId,
      body: `the night has developed. taps are open for 3 days → see the reveal.`,
      blast: "checked-in",
      path: `/e/${e.meta?.slug ?? ""}/reveal`,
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
      body: `new time: ${when}. same night, different clock.`,
      blast: "going",
      path: `/e/${e.meta?.slug ?? ""}`,
    });
  }

  // matches are private — never the group chat. whatsapp goes to the person
  // who ISN'T on the page (the actor just saw the in-app toast).
  if (e.verb === "connection.matched" || e.verb === "connection.made") {
    const { aId, bId, kind, slug } = (e.meta ?? {}) as Record<string, string>;
    const otherId = [aId, bId].find((id) => id && id !== e.actorId);
    if (!otherId || !e.actorId) return;
    const [other, actor] = await Promise.all([
      db.user.findUnique({ where: { id: otherId } }),
      db.user.findUnique({ where: { id: e.actorId } }),
    ]);
    if (!other?.phone || !actor) return;
    const link = `${appUrl()}/e/${slug}/reveal`;
    const body =
      e.verb === "connection.matched"
        ? `♥ it's mutual — @${actor.name} tapped ${kind} back. answer the private ask on the reveal page.\n${link}`
        : `connected ♥ you and @${actor.name} matched on ${kind}. ${
            kind === "network" ? "their linkedin" : "their number"
          } is in the connected list.\n${link}`;
    await sendWhatsApp(other.phone, body);
    return;
  }

  // the reminder already speaks in the group chat (sendDayOfReminder) —
  // this rule only carries it outward
  if (e.verb === "reminder.sent") {
    await deliver(
      {
        eventId: e.eventId,
        body: `tonight's the night ✶ ${e.meta?.title ?? "see you there"}. still in? tap yes on the page.`,
        blast: "going",
        path: `/e/${e.meta?.slug ?? ""}`,
      },
      [whatsapp],
    );
  }
}
