import webpush from "web-push";
import { db } from "./db";
import { log } from "./log";

/** Web push — the re-engagement channel that needs no native app and no
 *  WhatsApp credentials, just a browser that opted in. Mirrors the WhatsApp
 *  adapter's philosophy: no VAPID keys → every send is a silent no-op, so
 *  the feature is dark until configured, never broken.
 *
 *  Generate keys once:  npx web-push generate-vapid-keys
 *  Then set VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY (+ NEXT_PUBLIC_VAPID_PUBLIC_KEY
 *  = the same public key, exposed to the subscribe button). */

const PUBLIC = process.env.VAPID_PUBLIC_KEY;
const PRIVATE = process.env.VAPID_PRIVATE_KEY;
const SUBJECT = process.env.VAPID_SUBJECT ?? "mailto:offline@gmail.com";

let configured = false;
function ensureConfigured(): boolean {
  if (configured) return true;
  if (!PUBLIC || !PRIVATE) return false;
  webpush.setVapidDetails(SUBJECT, PUBLIC, PRIVATE);
  configured = true;
  return true;
}

export const pushEnabled = () => Boolean(PUBLIC && PRIVATE);

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
}

/** Send one notification to every subscription a user has. Returns how many
 *  landed. Dead subscriptions (410/404) are pruned so the list self-heals. */
export async function sendPushToUser(
  userId: string,
  payload: PushPayload,
): Promise<{ sent: number; failed: number }> {
  if (!ensureConfigured()) return { sent: 0, failed: 0 };

  const subs = await db.pushSubscription.findMany({ where: { userId } });
  let sent = 0;
  let failed = 0;

  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify(payload),
        );
        sent++;
      } catch (err) {
        failed++;
        const code = (err as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) {
          // gone for good — drop it so we stop trying
          await db.pushSubscription
            .delete({ where: { id: s.id } })
            .catch(() => {});
        } else {
          log.warn("push send failed", { userId, code, err: String(err) });
        }
      }
    }),
  );

  return { sent, failed };
}

/** Store (or refresh) a browser's subscription. Endpoint is unique, so a
 *  re-subscribe upserts rather than duplicating. */
export async function saveSubscription(
  userId: string,
  sub: { endpoint: string; keys: { p256dh: string; auth: string } },
) {
  await db.pushSubscription.upsert({
    where: { endpoint: sub.endpoint },
    create: {
      userId,
      endpoint: sub.endpoint,
      p256dh: sub.keys.p256dh,
      auth: sub.keys.auth,
    },
    update: { userId, p256dh: sub.keys.p256dh, auth: sub.keys.auth },
  });
}

export async function removeSubscription(endpoint: string) {
  await db.pushSubscription.deleteMany({ where: { endpoint } });
}
