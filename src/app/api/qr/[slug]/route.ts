import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { db } from "@/lib/db";
import { getUserId } from "@/lib/session";
import { currentDoorToken } from "@/lib/door";

/** Host-only: rotating door QR + fallback code. */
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
  // native-camera scans open this url on the GUEST's phone — localhost
  // would strand them, so prefer the configured public url when it's real.
  // (the in-app scanner only reads the ?t= token, so it works either way.)
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "");
  const origin =
    appUrl && !/localhost|127\.0\.0\.1/.test(appUrl)
      ? /^https?:\/\//i.test(appUrl)
        ? appUrl
        : `https://${appUrl}`
      : new URL(req.url).origin;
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
