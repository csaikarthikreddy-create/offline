import { mkdir, readFile, writeFile, unlink } from "fs/promises";
import path from "path";

/** Media storage adapter. Shots/selfies used to live as base64 in the db —
 *  fine for a demo, brutal at 500 real guests. Adapter contract:
 *  saveMedia(data-url) → a stored ref; refs are either legacy "data:" urls
 *  (still honored everywhere) or "media:<key>" pointing at the store.
 *  v1 store = local disk (.data/media). S3/R2 = implement the same two
 *  functions against the bucket and set MEDIA_S3_BUCKET — nothing else moves. */

// deployed: point MEDIA_DIR at the persistent volume (e.g. /data/media)
const ROOT = process.env.MEDIA_DIR ?? path.join(process.cwd(), ".data", "media");

// an unset MEDIA_DIR in production means shots land on the EPHEMERAL
// container disk and vanish on the next deploy — loud warning, once.
if (process.env.NODE_ENV === "production" && !process.env.MEDIA_DIR) {
  console.warn(
    "⚠ MEDIA_DIR is not set — one-shot photos are being written to the " +
      "container's ephemeral disk and WILL BE LOST on redeploy. Point " +
      "MEDIA_DIR at the persistent volume (e.g. /data/media).",
  );
}

const parseDataUrl = (dataUrl: string) => {
  const m = dataUrl.match(/^data:(image\/\w+);base64,(.+)$/s);
  if (!m) throw new Error("not a data url");
  return { mime: m[1], buf: Buffer.from(m[2], "base64") };
};

/** Persist a data-url; returns the ref to store in the db. */
export async function saveMedia(kind: string, id: string, dataUrl: string): Promise<string> {
  // S3 path: plug the bucket client in here; same signature, same ref shape.
  const { mime, buf } = parseDataUrl(dataUrl);
  const ext = mime.split("/")[1] === "png" ? "png" : "jpg";
  const key = `${kind}/${id}.${ext}`;
  const file = path.join(ROOT, key);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, buf);
  return `media:${key}`;
}

/** True when a stored ref needs the media route (vs an inline data-url). */
export const isMediaRef = (ref: string) => ref.startsWith("media:");

/** Public URL for any stored ref — inline data-urls pass through. */
export function mediaUrl(ref: string): string {
  return isMediaRef(ref) ? `/api/media/${ref.slice(6)}` : ref;
}

/** Remove a stored media object. Inline data-urls have nothing on disk, so
 *  they're a no-op. Used by account deletion — a missing file is fine. */
export async function deleteMedia(ref: string): Promise<void> {
  if (!isMediaRef(ref)) return;
  const key = ref.slice(6);
  if (key.includes("..")) return;
  await unlink(path.join(ROOT, key)).catch(() => {});
}

/** Raw bytes + mime for a stored ref (data-url or media key). */
export async function readMedia(ref: string): Promise<{ buf: Buffer; mime: string }> {
  if (!isMediaRef(ref)) {
    const { mime, buf } = parseDataUrl(ref);
    return { buf, mime };
  }
  const key = ref.slice(6);
  if (key.includes("..")) throw new Error("bad key");
  const buf = await readFile(path.join(ROOT, key));
  return { buf, mime: key.endsWith(".png") ? "image/png" : "image/jpeg" };
}
