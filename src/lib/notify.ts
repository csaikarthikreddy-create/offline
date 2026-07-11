import { db } from "./db";
import type { DomainEvent } from "./events";

/** Notifications module — isolated on purpose.
 *  Triggers map domain events → notification intents; adapters deliver them.
 *  v1 ships one adapter (inAppChat: the agent speaks in the event group chat).
 *  Push/SMS later = one more adapter here, zero changes anywhere else. */

interface Intent {
  eventId: string;
  body: string;
  kind?: string;
}

type Adapter = (intent: Intent) => Promise<void>;

const inAppChat: Adapter = async ({ eventId, body, kind }) => {
  await db.chatMessage.create({
    data: { eventId, userId: null, body, kind: kind ?? "system" },
  });
};

// future: const sms: Adapter = ...; const push: Adapter = ...
const adapters: Adapter[] = [inAppChat];

const deliver = async (intent: Intent) => {
  for (const a of adapters) await a(intent);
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
    });
  }
}
