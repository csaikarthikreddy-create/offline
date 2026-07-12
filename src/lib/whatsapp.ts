import { db } from "./db";
import { canonicalPhone } from "./session";
import { uniqueFromHint } from "./usernames";

/** WhatsApp Business (Meta Cloud API) channel.
 *  The agent brain is channel-agnostic — this module only adapts:
 *  webhook payload in → (phone, text) → agent → reply text out.
 *  No credentials → inbound still works (the simulator reads the reply
 *  from the webhook response); outbound send is skipped. */

export interface InboundMessage {
  from: string; // sender phone, digits only (wa_id)
  text: string;
  profileName?: string;
}

/** Meta Cloud API webhook payload → the one message we care about. */
export function parseInbound(payload: unknown): InboundMessage | null {
  try {
    const value = (payload as {
      entry?: { changes?: { value?: Record<string, unknown> }[] }[];
    }).entry?.[0]?.changes?.[0]?.value as
      | {
          messages?: { from?: string; type?: string; text?: { body?: string } }[];
          contacts?: { profile?: { name?: string } }[];
        }
      | undefined;
    const msg = value?.messages?.[0];
    if (!msg?.from || msg.type !== "text" || !msg.text?.body) return null;
    return {
      from: msg.from,
      text: msg.text.body,
      profileName: value?.contacts?.[0]?.profile?.name,
    };
  } catch {
    return null;
  }
}

/** WhatsApp identity = phone. Same user pool as the web app, so a host
 *  who joined on the web keeps their name and events over WhatsApp. */
export async function findOrCreateUserByPhone(phone: string, nameHint?: string) {
  const canon = canonicalPhone(phone);
  const users = await db.user.findMany();
  const existing = users.find((u) => canonicalPhone(u.phone) === canon);
  if (existing) return existing;
  const name = await uniqueFromHint(nameHint);
  return db.user.create({ data: { phone: canon, name } });
}

/** Relative event links don't survive a chat app — absolutize them. */
export function absolutizeLinks(text: string, origin: string) {
  return text.replace(/(^|[\s(])\/e\//g, `$1${origin}/e/`);
}

/** Send a text via the Cloud API. No-op (returns false) without credentials. */
export async function sendWhatsApp(to: string, text: string): Promise<boolean> {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) return false;

  const res = await fetch(
    `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { body: text, preview_url: true },
      }),
      signal: AbortSignal.timeout(10000),
    },
  );
  if (!res.ok) {
    console.error("[whatsapp] send failed", res.status, await res.text());
    return false;
  }
  return true;
}
