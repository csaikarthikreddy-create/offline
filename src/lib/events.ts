import { db } from "./db";
import { captureError } from "./log";

/** The append-only domain-event stream. Every feature calls emit() —
 *  the agent queries this log ("your last 3 events…") and the notification
 *  triggers subscribe to it. Adding a feature = emitting a new verb;
 *  adding a channel = a new adapter in notify.ts. Never a new pipeline. */

export interface DomainEvent {
  actorId?: string | null;
  verb: string; // event.created | rsvp.created | guest.checked_in | shot.taken | reveal.published | tap.created | connection.made | ...
  objectType: string;
  objectId: string;
  eventId?: string | null;
  meta?: Record<string, unknown>;
}

export async function emit(e: DomainEvent) {
  await db.activityLog.create({
    data: {
      actorId: e.actorId ?? null,
      verb: e.verb,
      objectType: e.objectType,
      objectId: e.objectId,
      eventId: e.eventId ?? null,
      meta: e.meta ? JSON.stringify(e.meta) : null,
    },
  });
  // fire-and-forget triggers; a failed notification never breaks the action,
  // but it IS captured now instead of vanishing into the void
  try {
    const { notify } = await import("./notify");
    await notify(e);
  } catch (err) {
    captureError(err, { where: "notify", verb: e.verb, eventId: e.eventId });
  }
}
