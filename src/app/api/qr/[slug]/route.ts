import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { db } from "@/lib/db";
import { getUserId } from "@/lib/session";
import { currentDoorToken } from "@/lib/door";

/** Host-only: the rotating door QR. The client polls this; the QR re-renders
 *  each 30s window. Encodes the check-in URL with the current token. */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const viewerId = await getUserId();
  const event = await db.event.findUnique({ where: { slug } });
  if (!event) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (viewerId !== event.hostId)
    return NextResponse.json({ error: "host only" }, { status: 403 });

  const { token, secondsLeft } = currentDoorToken(event.id);
  const origin = new URL(req.url).origin;
  const checkinUrl = `${origin}/e/${slug}/checkin?t=${token}`;
  const svg = await QRCode.toString(checkinUrl, {
    type: "svg",
    margin: 1,
    color: { dark: "#0a0a0a", light: "#fafafa" },
  });

  return NextResponse.json({
    svg,
    secondsLeft,
    secretCode: event.secretCode,
    checkinUrl,
  });
}
