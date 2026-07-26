import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { db } from "@/lib/db";
import { runAgent, type ChatTurn } from "@/lib/agent/run";
import {
  describeWebhookPayload,
  findOrCreateUserByPhone,
  formatWhatsAppBody,
  parseInbound,
  sendWhatsApp,
  type InboundMessage,
} from "@/lib/whatsapp";
import { rateLimit } from "@/lib/ratelimit";

/** WhatsApp Business webhook — the agent, over chat.
 *  A host texts one sentence to the business number; the same agent brain
 *  that powers the in-app chat answers, creates the event, and replies
 *  with the poster link. History lives in the same agentChat table, so a
 *  conversation can hop between web and WhatsApp mid-thread.
 *
 *  Setup (Meta app dashboard → WhatsApp → Configuration):
 *  - callback url: https://<host>/api/whatsapp
 *  - verify token: WHATSAPP_VERIFY_TOKEN
 *  - outbound: WHATSAPP_TOKEN + WHATSAPP_PHONE_NUMBER_ID
 *  Without credentials the route still processes messages and returns the
 *  reply in the response body — /whatsapp-sim uses that for local demos. */

export const dynamic = "force-dynamic";

/** processed wamids (in-memory — per-instance is fine for dev/demo) */
const seenMessageIds = new Set<string>();

async function handleInbound(inbound: InboundMessage, origin: string) {
  const tag = inbound.messageId?.slice(-8) ?? "no-id";
  console.log(`[whatsapp] handling ${tag} from=${inbound.from}`);

  if (inbound.messageId) {
    if (seenMessageIds.has(inbound.messageId)) {
      console.log(`[whatsapp] deduped ${tag}`);
      return;
    }
    seenMessageIds.add(inbound.messageId);
    if (seenMessageIds.size > 500)
      seenMessageIds.delete(seenMessageIds.values().next().value!);
  }

  try {
    rateLimit(`wa:${inbound.from}`, 10, 60 * 1000, "texting");
    const user = await findOrCreateUserByPhone(inbound.from, inbound.profileName);
    const clean = inbound.text.trim().slice(0, 600);
    if (!clean) return;

    console.log(`[whatsapp] agent in ${tag} @${user.name}: "${clean.slice(0, 80)}"`);

    await db.agentChat.create({
      data: { userId: user.id, role: "user", body: clean },
    });
    // latest 30 turns, oldest→newest — desc+reverse so new messages are never cut off
    const rows = await db.agentChat.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    rows.reverse();
    const history: ChatTurn[] = rows.map((r) => ({
      role: r.role as "user" | "agent",
      body: r.body,
    }));

    const raw = await runAgent(user, history);
    await db.agentChat.create({
      data: { userId: user.id, role: "agent", body: raw },
    });

    const reply = formatWhatsAppBody(raw, origin);
    const sent = await sendWhatsApp(inbound.from, raw, origin).catch(() => false);
    console.log(
      `[whatsapp] agent out ${tag} sent=${sent} reply="${reply.slice(0, 80)}${reply.length > 80 ? "…" : ""}"`,
    );
    if (!sent) console.error("[whatsapp] outbound send failed for", inbound.from);
  } catch (err) {
    if (inbound.messageId) seenMessageIds.delete(inbound.messageId);
    console.error(`[whatsapp] handler failed ${tag}`, err);
    throw err;
  }
}

/** Meta's subscription handshake. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const mode = q.get("hub.mode");
  const expected = process.env.WHATSAPP_VERIFY_TOKEN ?? "offline-dev";
  const ok = mode === "subscribe" && q.get("hub.verify_token") === expected;
  console.log(`[whatsapp] GET verify mode=${mode ?? "-"} ok=${ok}`);
  if (ok) return new NextResponse(q.get("hub.challenge") ?? "", { status: 200 });
  return new NextResponse("verification failed", { status: 403 });
}

/** Meta signs every webhook POST with the app secret. When the secret is
 *  set, an unsigned or mis-signed request is an impersonation attempt —
 *  reject it. Without the secret (local sim), skip. */
function verifySignature(rawBody: string, header: string | null): boolean {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret) return true;
  if (!header?.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const given = header.slice("sha256=".length);
  if (given.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(given, "hex"), Buffer.from(expected, "hex"));
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  if (!verifySignature(rawBody, req.headers.get("x-hub-signature-256"))) {
    console.error("[whatsapp] POST bad signature — dropped");
    return NextResponse.json({ error: "bad signature" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    console.error("[whatsapp] POST bad json");
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }

  const summary = describeWebhookPayload(payload);
  const inbound = parseInbound(payload);
  console.log(`[whatsapp] POST ${summary}${inbound ? " → queued" : " → ack only"}`);

  // statuses/read receipts/non-text: acknowledge and move on
  if (!inbound) return NextResponse.json({ ok: true });

  // Meta times out webhooks in ~20s — ack immediately, run the agent async.
  const origin = process.env.NEXT_PUBLIC_APP_URL ?? req.nextUrl.origin;
  void handleInbound(inbound, origin).catch((err) =>
    console.error("[whatsapp] async handler failed", err),
  );
  return NextResponse.json({ ok: true });
}
