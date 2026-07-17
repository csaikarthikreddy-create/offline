import { db } from "./db";
import { log } from "./log";

/** The delivery ledger. Every outbound notification records whether it
 *  actually went out — so "did the reveal blast send?" is a query, not a
 *  guess. Writing the ledger must never break a send, so failures here are
 *  swallowed (and logged). */

type Channel = "inapp" | "whatsapp" | "push";
type Status = "sent" | "skipped" | "failed";

export async function recordDelivery(entry: {
  channel: Channel;
  status: Status;
  target?: string | null;
  kind?: string | null;
  eventId?: string | null;
  error?: string | null;
}) {
  try {
    await db.deliveryLog.create({
      data: {
        channel: entry.channel,
        status: entry.status,
        target: entry.target ?? null,
        kind: entry.kind ?? null,
        eventId: entry.eventId ?? null,
        error: entry.error ?? null,
      },
    });
  } catch (e) {
    log.warn("delivery ledger write failed", { err: String(e) });
  }
}
