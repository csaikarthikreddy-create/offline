import { readFile } from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";

/** Serve category illustrations from the persistent media volume first,
 *  then from public/categories/ (baked into the image at deploy).
 *  Lets hosts drop art into /data/media/categories/ on Railway without
 *  rebuilding, while committed files in public/ still work locally. */

const MEDIA_ROOT = process.env.MEDIA_DIR ?? path.join(process.cwd(), ".data", "media");
const PUBLIC_ROOT = path.join(process.cwd(), "public", "categories");

function mimeFor(file: string) {
  const ext = path.extname(file).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".gif") return "image/gif";
  return "application/octet-stream";
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ file: string }> },
) {
  const file = (await params).file;
  if (!file || file.includes("..") || file.includes("/")) {
    return new NextResponse("not found", { status: 404 });
  }

  for (const root of [path.join(MEDIA_ROOT, "categories"), PUBLIC_ROOT]) {
    try {
      const buf = await readFile(path.join(root, file));
      return new NextResponse(buf, {
        headers: {
          "Content-Type": mimeFor(file),
          "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
        },
      });
    } catch {
      /* try next root */
    }
  }

  return new NextResponse("not found", { status: 404 });
}
