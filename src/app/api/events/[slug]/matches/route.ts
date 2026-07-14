import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hasEventAccess, matchesFor } from "@/lib/services";
import { getUserId } from "@/lib/session";

/** Polling endpoint for the reveal page's live bits: the viewer's mutual
 *  matches + consent state. Viewer-scoped — you only ever see your own,
 *  so the first tapper learns it's mutual without a reload. */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const viewerId = await getUserId();
  if (!viewerId) return NextResponse.json({ error: "sign in" }, { status: 401 });

  const event = await db.event.findUnique({ where: { slug } });
  if (!event) return NextResponse.json({ error: "not found" }, { status: 404 });

  const key = new URL(req.url).searchParams.get("k");
  if (!(await hasEventAccess(event, viewerId, key)))
    return NextResponse.json({ error: "not found" }, { status: 404 });

  return NextResponse.json({ matches: await matchesFor(event.id, viewerId) });
}
