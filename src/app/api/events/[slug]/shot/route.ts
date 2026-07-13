import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getUserId } from "@/lib/session";
import { saveShot } from "@/lib/services";
import { rateLimit } from "@/lib/ratelimit";

/** One-shot upload — binary multipart, not a server action. Phone-camera
 *  jpegs travel as blobs (no base64 ×1.37 inflation) and dodge the server
 *  action bodySizeLimit that silently killed shots in production. Same
 *  pattern as the poster-card capture. */

// dataUrl limits in saveShot are 3M/2M chars ≈ these binary sizes
const MAX_SHOT_BYTES = 2_200_000;
const MAX_SELFIE_BYTES = 1_450_000;

const toDataUrl = async (b: Blob) =>
  `data:image/jpeg;base64,${Buffer.from(await b.arrayBuffer()).toString("base64")}`;

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const userId = await getUserId();
  if (!userId)
    return NextResponse.json({ error: "who are you" }, { status: 401 });

  try {
    rateLimit(`shot:${userId}`, 6, 60 * 1000, "shooting");
    const fd = await req.formData();
    const shot = fd.get("shot");
    const selfie = fd.get("selfie");
    if (!(shot instanceof Blob))
      return NextResponse.json({ error: "no frame" }, { status: 400 });
    if (shot.size > MAX_SHOT_BYTES)
      return NextResponse.json({ error: "capture too large" }, { status: 413 });
    if (selfie instanceof Blob && selfie.size > MAX_SELFIE_BYTES)
      return NextResponse.json({ error: "selfie too large" }, { status: 413 });

    await saveShot(
      slug,
      userId,
      await toDataUrl(shot),
      selfie instanceof Blob ? await toDataUrl(selfie) : undefined,
    );
    revalidatePath("/me");
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { error: (e as Error).message },
      { status: 400 },
    );
  }
}
