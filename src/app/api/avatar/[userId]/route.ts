import { NextResponse } from "next/server";
import { userFace } from "@/lib/services";

/** A user's polaroid face — selfie if we have it, else the one-shot composite. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  const { userId } = await params;
  const face = await userFace(userId);
  if (!face?.imageData)
    return NextResponse.json({ error: "no face yet" }, { status: 404 });

  const b64 = face.imageData.split(",")[1];
  return new NextResponse(Buffer.from(b64, "base64"), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=60",
    },
  });
}
