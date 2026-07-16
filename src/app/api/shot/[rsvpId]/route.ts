import { NextResponse } from "next/server";
import { canViewShot } from "@/lib/services";
import { getUserId } from "@/lib/session";
import { db } from "@/lib/db";
import { readMedia } from "@/lib/storage";
import { verifyShotLinkToken } from "@/lib/shot-link";

/** Serve a one shot — only if you were there too (or it's yours).
 *  `?t=` is the capability path: a signed per-shot token minted when we
 *  text someone their own print — WhatsApp's fetcher has no cookie. */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ rsvpId: string }> },
) {
  const { rsvpId } = await params;
  const token = new URL(req.url).searchParams.get("t");
  const tokenOk = !!token && verifyShotLinkToken(rsvpId, token);
  const viewerId = tokenOk ? null : await getUserId();
  if (!tokenOk && !(await canViewShot(viewerId, rsvpId)))
    return NextResponse.json({ error: "not visible" }, { status: 403 });

  const r = await db.rsvp.findUnique({ where: { id: rsvpId } });
  if (!r?.shotData)
    return NextResponse.json({ error: "not found" }, { status: 404 });

  try {
    // handles both legacy inline data-urls and media-store refs
    const { buf, mime } = await readMedia(r.shotData);
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type": mime,
        "Cache-Control": "private, max-age=60",
      },
    });
  } catch {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
}
