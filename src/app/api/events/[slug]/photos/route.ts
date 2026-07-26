import { NextResponse } from "next/server";
import { getUserId } from "@/lib/session";
import { addCollagePhoto, clearCollagePhotos } from "@/lib/services";
import { rateLimit } from "@/lib/ratelimit";

/** Host-only: photos taped into the collage (max 3). Raw jpeg blob in,
 *  same transport as the poster upload. */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "who are you" }, { status: 401 });
  try {
    rateLimit(`collage:${userId}`, 10, 60 * 1000, "taping photos");
    const blob = await req.blob();
    if (blob.size > 2_000_000)
      return NextResponse.json({ error: "photo too large" }, { status: 413 });
    const mime = blob.type === "image/png" ? "image/png" : "image/jpeg";
    const buf = Buffer.from(await blob.arrayBuffer());
    await addCollagePhoto(userId, slug, `data:${mime};base64,${buf.toString("base64")}`);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "who are you" }, { status: 401 });
  try {
    await clearCollagePhotos(userId, slug);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
