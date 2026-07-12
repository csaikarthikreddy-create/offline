import { NextResponse } from "next/server";
import { userFace } from "@/lib/services";
import { readMedia } from "@/lib/storage";

/** A user's polaroid face — selfie if we have it, else the one-shot composite. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  const { userId } = await params;
  const face = await userFace(userId);
  if (!face?.imageData)
    return NextResponse.json({ error: "no face yet" }, { status: 404 });

  try {
    // handles both legacy inline data-urls and media-store refs
    const { buf, mime } = await readMedia(face.imageData);
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type": mime,
        "Cache-Control": "public, max-age=60",
      },
    });
  } catch {
    return NextResponse.json({ error: "no face yet" }, { status: 404 });
  }
}
