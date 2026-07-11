import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { db } from "@/lib/db";
import { getUserId } from "@/lib/session";
import { currentDoorToken } from "@/lib/door";
import { listDoorQueue } from "@/lib/services";

/** Host-only: rotating door QR + who is knocking (for the stamp queue). */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const viewerId = await getUserId();
  const event = await db.event.findUnique({ where: { slug } });
  if (!event) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (!viewerId || viewerId !== event.hostId)
    return NextResponse.json({ error: "host only" }, { status: 403 });

  const { token, secondsLeft } = currentDoorToken(event.id);
  const origin = new URL(req.url).origin;
  const checkinUrl = `${origin}/e/${slug}/checkin?t=${token}`;
  const svg = await QRCode.toString(checkinUrl, {
    type: "svg",
    margin: 1,
    color: { dark: "#0a0a0a", light: "#fafafa" },
  });

  const queue = await listDoorQueue(slug, viewerId);

  return NextResponse.json({
    svg,
    secondsLeft,
    secretCode: event.secretCode,
    checkinUrl,
    queue: queue.map((q) => ({
      userId: q.userId,
      name: q.name,
      guestNumber: q.guestNumber,
      hasAvatar: q.hasAvatar,
      via: q.via,
    })),
  });
}
