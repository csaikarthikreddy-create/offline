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
  messageId?: string; // wamid — used to dedupe Meta's delivery retries
}

/** Summarize a webhook body for logs — never log full payloads (PII). */
export function describeWebhookPayload(payload: unknown): string {
  try {
    const value = (payload as {
      entry?: { changes?: { value?: Record<string, unknown> }[] }[];
    }).entry?.[0]?.changes?.[0]?.value as
      | {
          messages?: { from?: string; type?: string; text?: { body?: string }; id?: string }[];
          statuses?: { id?: string; status?: string; recipient_id?: string }[];
        }
      | undefined;

    const msg = value?.messages?.[0];
    if (msg?.from) {
      const preview = msg.text?.body?.slice(0, 80) ?? "";
      return `message type=${msg.type ?? "?"} from=${msg.from} id=${msg.id ?? "?"} text="${preview}"`;
    }

    const status = value?.statuses?.[0];
    if (status) {
      return `status id=${status.id ?? "?"} state=${status.status ?? "?"} to=${status.recipient_id ?? "?"}`;
    }

    return "payload (no message or status)";
  } catch {
    return "payload (unparseable)";
  }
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
      messageId: (msg as { id?: string }).id,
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

/** Public app origin for absolute links in chat channels. */
export const appOrigin = () => {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (!raw) return "";
  const base = raw.replace(/\/$/, "");
  // chat apps only autolink full https urls — a bare domain in the env
  // var must not leak scheme-less links into messages
  return /^https?:\/\//i.test(base) ? base : `https://${base}`;
};

/** Relative event links don't survive a chat app — absolutize them. */
export function absolutizeLinks(text: string, origin: string) {
  return formatWhatsAppBody(text, origin);
}

/** WhatsApp mobile only autolinks full https URLs — not `/e/slug` and not
 *  `→ https://…`. Normalize every outbound message. */
export function formatWhatsAppBody(text: string, origin?: string): string {
  const base = (origin ?? appOrigin()).replace(/\/$/, "");
  let out = text;

  if (base) {
    const withProto = /^https?:\/\//i.test(base) ? base : `https://${base}`;
    // decoration immediately before a link breaks tap-to-open on mobile
    out = out.replace(/[→➜•·]\s*(?=\/e\/|https?:\/\/)/g, "");
    // /e/slug → https://host/e/slug
    out = out.replace(/(^|[\s([{"'])((?:\/e\/)[^\s)\]>,"']+)/g, (_, pre, path) => {
      return `${pre}${withProto}${path}`;
    });
    // host/e/slug without scheme
    const host = withProto.replace(/^https?:\/\//i, "");
    out = out.replace(
      new RegExp(`(^|[\\s(])(${host.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/e/[^\\s)>,"']+)`, "gi"),
      (_, pre, url) => `${pre}https://${url}`,
    );
  }

  // ensure a line break before the link so mobile parses it cleanly
  out = out.replace(/([^\n])(https?:\/\/[^\s<>"']+)/g, (_, pre, url) => {
    const clean = url.replace(/[.,;:!?)]+$/, "");
    return `${pre}\n${clean}`;
  });

  return out.replace(/\n{3,}/g, "\n\n").trim();
}

/** Send an image (by public URL) with a caption. Same no-op-without-creds
 *  contract as sendWhatsApp — callers should fall back to a plain text. */
export async function sendWhatsAppImage(
  to: string,
  imageUrl: string,
  caption: string,
  origin?: string,
): Promise<boolean> {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) {
    console.warn("[whatsapp] image skipped — no credentials in env");
    return false;
  }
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
        to: canonicalPhone(to),
        type: "image",
        image: {
          link: imageUrl,
          // whatsapp caps captions at 1024 chars
          caption: formatWhatsAppBody(caption, origin).slice(0, 1024),
        },
      }),
      signal: AbortSignal.timeout(15000),
    },
  );
  if (!res.ok) {
    console.error("[whatsapp] image send failed", res.status, await res.text());
    return false;
  }
  return true;
}

/** Send a text via the Cloud API. No-op (returns false) without credentials.
 *  Meta's inbound wa_id is often 10 digits — outbound needs E.164 (e.g. 1…). */
export async function sendWhatsApp(
  to: string,
  text: string,
  origin?: string,
): Promise<boolean> {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) {
    console.warn("[whatsapp] skipped — no credentials in env");
    return false;
  }

  const recipient = canonicalPhone(to);
  const body = formatWhatsAppBody(text, origin);
  const hasUrl = /https?:\/\//i.test(body);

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
        to: recipient,
        type: "text",
        text: { body, preview_url: hasUrl },
      }),
      signal: AbortSignal.timeout(10000),
    },
  );
  if (!res.ok) {
    console.error("[whatsapp] send failed", res.status, await res.text());
    return false;
  }
  console.log(`[whatsapp] sent to ${recipient}`);
  return true;
}
