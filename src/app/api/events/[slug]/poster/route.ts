import { NextResponse } from "next/server";
import { getUserId } from "@/lib/session";
import { saveCustomPoster, clearCustomPoster } from "@/lib/services";
import { rateLimit } from "@/lib/ratelimit";

/** Host-only: hang your own artwork as the poster. The client already
 *  cover-cropped it square; here we verify the bytes really are an image
 *  (magic numbers, not the claimed content-type) and cap the size. */

const sniffImage = (b: Buffer): string | null => {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff)
    return "image/jpeg";
  if (
    b.length > 7 &&
    b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 &&
    b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a
  )
    return "image/png";
  if (
    b.length > 11 &&
    b.toString("ascii", 0, 4) === "RIFF" &&
    b.toString("ascii", 8, 12) === "WEBP"
  )
    return "image/webp";
  return null;
};

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const userId = await getUserId();
  if (!userId)
    return NextResponse.json({ error: "who are you" }, { status: 401 });

  try {
    rateLimit(`posterup:${userId}`, 6, 60 * 1000, "uploading");
    const blob = await req.blob();
    if (blob.size > 4_000_000)
      return NextResponse.json({ error: "poster too large (4mb max)" }, { status: 413 });
    const buf = Buffer.from(await blob.arrayBuffer());
    const mime = sniffImage(buf);
    if (!mime)
      return NextResponse.json(
        { error: "that's not an image we can hang (jpeg/png/webp)" },
        { status: 415 },
      );
    const dataUrl = `data:${mime};base64,${buf.toString("base64")}`;
    await saveCustomPoster(userId, slug, dataUrl);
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
  if (!userId)
    return NextResponse.json({ error: "who are you" }, { status: 401 });
  try {
    await clearCustomPoster(userId, slug);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
