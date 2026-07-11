import { NextResponse } from "next/server";
import { canViewShot } from "@/lib/services";
import { getUserId } from "@/lib/session";
import { db } from "@/lib/db";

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

  const b64 = r.shotData.split(",")[1];
  return new NextResponse(Buffer.from(b64, "base64"), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "private, max-age=60",
    },
  });
}
