import { NextResponse } from "next/server";
import { getUserId } from "@/lib/session";
import { saveVoiceNote, clearVoiceNote } from "@/lib/services";
import { rateLimit } from "@/lib/ratelimit";
import { db } from "@/lib/db";
import { readMedia } from "@/lib/storage";

/** The host's voice-note cover. GET serves the audio (same exposure as the
 *  poster — the invite page is the gate); POST/DELETE are host-only. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const event = await db.event.findUnique({
    where: { slug },
    select: { voiceNoteRef: true },
  });
  if (!event?.voiceNoteRef)
    return NextResponse.json({ error: "no voice note" }, { status: 404 });
  try {
    const { buf, mime } = await readMedia(event.voiceNoteRef);
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type": mime,
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch {
    return NextResponse.json({ error: "no voice note" }, { status: 404 });
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "who are you" }, { status: 401 });

  try {
    rateLimit(`voice:${userId}`, 6, 60 * 1000, "recording");
    const blob = await req.blob();
    if (blob.size > 1_000_000)
      return NextResponse.json({ error: "keep it under ~10 seconds" }, { status: 413 });
    const mime = blob.type.startsWith("audio/") ? blob.type : "audio/webm";
    const buf = Buffer.from(await blob.arrayBuffer());
    const dataUrl = `data:${mime};base64,${buf.toString("base64")}`;
    await saveVoiceNote(userId, slug, dataUrl);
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
    await clearVoiceNote(userId, slug);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
