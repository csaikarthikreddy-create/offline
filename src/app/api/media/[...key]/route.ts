import { NextResponse } from "next/server";
import { readMedia } from "@/lib/storage";

/** Serves disk-stored shots/selfies. Keys are opaque; the real gate is that
 *  refs only surface through revealFor/avatar, which enforce who sees what. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ key: string[] }> },
) {
  const { key } = await params;
  try {
    const { buf, mime } = await readMedia(`media:${key.join("/")}`);
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type": mime,
        "Cache-Control": "public, max-age=3600, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
}
