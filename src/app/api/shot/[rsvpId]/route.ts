import { NextResponse } from "next/server";
import { canViewShot } from "@/lib/services";
import { getUserId } from "@/lib/session";
import { db } from "@/lib/db";
import { readMedia } from "@/lib/storage";

/** Serve a one shot — only if you were at that night too (or it's yours). */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ rsvpId: string }> },
) {
  const { rsvpId } = await params;
  const viewerId = await getUserId();
  if (!(await canViewShot(viewerId, rsvpId)))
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
