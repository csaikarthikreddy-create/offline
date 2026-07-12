import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { runAgent, type ChatTurn } from "@/lib/agent/run";
import {
  absolutizeLinks,
  findOrCreateUserByPhone,
  parseInbound,
  sendWhatsApp,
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

/** Meta's subscription handshake. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const expected = process.env.WHATSAPP_VERIFY_TOKEN ?? "offline-dev";
  if (q.get("hub.mode") === "subscribe" && q.get("hub.verify_token") === expected) {
    return new NextResponse(q.get("hub.challenge") ?? "", { status: 200 });
  }
  return new NextResponse("verification failed", { status: 403 });
}

export async function POST(req: NextRequest) {
  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }

  const inbound = parseInbound(payload);
  // statuses/read receipts/non-text: acknowledge and move on
  if (!inbound) return NextResponse.json({ ok: true });

  try {
    rateLimit(`wa:${inbound.from}`, 10, 60 * 1000, "texting");
    const user = await findOrCreateUserByPhone(inbound.from, inbound.profileName);
    const clean = inbound.text.trim().slice(0, 600);
    if (!clean) return NextResponse.json({ ok: true });

    await db.agentChat.create({
      data: { userId: user.id, role: "user", body: clean },
    });
    const rows = await db.agentChat.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
      take: 30,
    });
    const history: ChatTurn[] = rows.map((r) => ({
      role: r.role as "user" | "agent",
      body: r.body,
    }));

    const raw = await runAgent(user, history);
    await db.agentChat.create({
      data: { userId: user.id, role: "agent", body: raw },
    });

    const origin = process.env.NEXT_PUBLIC_APP_URL ?? req.nextUrl.origin;
    const reply = absolutizeLinks(raw, origin);
    const sent = await sendWhatsApp(inbound.from, reply).catch(() => false);

    // the reply rides back in the response too — that's the simulator's path
    return NextResponse.json({ ok: true, sent, reply });
  } catch (err) {
    console.error("[whatsapp] webhook failed", err);
    // 200 so Meta doesn't hammer retries; the error is ours to log
    return NextResponse.json({ ok: false });
  }
}
