import { NextResponse } from "next/server";
import { getUserId } from "@/lib/session";
import { savePosterCard } from "@/lib/services";
import { rateLimit } from "@/lib/ratelimit";

/** Host-only: receives the browser-rendered poster capture as a raw blob
 *  (a megabyte of base64 through a server action trips React's flight
 *  parser — binary route upload is the honest transport). */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "who are you" }, { status: 401 });

  try {
    rateLimit(`card:${userId}`, 6, 60 * 1000, "capturing");
    const blob = await req.blob();
    if (blob.size > 4_000_000)
      return NextResponse.json({ error: "capture too large" }, { status: 413 });
    const mime = blob.type === "image/jpeg" ? "image/jpeg" : "image/png";
    const buf = Buffer.from(await blob.arrayBuffer());
    const dataUrl = `data:${mime};base64,${buf.toString("base64")}`;
    await savePosterCard(userId, slug, dataUrl);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
