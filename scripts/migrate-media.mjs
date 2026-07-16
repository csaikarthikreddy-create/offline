// migrate-media.mjs — move legacy base64 data-url shots/selfies out of the
// db and into the media store, leaving a small "media:<key>" ref behind.
// Idempotent: rows already holding media: refs are skipped. Run anywhere
// the db + MEDIA_DIR volume are reachable:
//
//   node scripts/migrate-media.mjs
//   railway run node scripts/migrate-media.mjs

import { PrismaClient } from "@prisma/client";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

const db = new PrismaClient();
const ROOT = process.env.MEDIA_DIR ?? path.join(process.cwd(), ".data", "media");

async function save(kind, id, dataUrl) {
  const m = dataUrl.match(/^data:(image\/\w+);base64,(.+)$/s);
  if (!m) return null;
  const ext = m[1].split("/")[1] === "png" ? "png" : "jpg";
  const key = `${kind}/${id}.${ext}`;
  const file = path.join(ROOT, key);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, Buffer.from(m[2], "base64"));
  return `media:${key}`;
}

async function main() {
  const rows = await db.rsvp.findMany({
    where: {
      OR: [
        { shotData: { startsWith: "data:" } },
        { selfieData: { startsWith: "data:" } },
      ],
    },
  });
  let moved = 0;
  for (const r of rows) {
    const data = {};
    if (r.shotData?.startsWith("data:")) {
      const ref = await save("shots", r.id, r.shotData);
      if (ref) data.shotData = ref;
    }
    if (r.selfieData?.startsWith("data:")) {
      const ref = await save("selfies", r.id, r.selfieData);
      if (ref) data.selfieData = ref;
    }
    if (Object.keys(data).length) {
      await db.rsvp.update({ where: { id: r.id }, data });
      moved++;
    }
  }
  console.log(`✶ migrated ${moved} rsvp rows into ${ROOT}`);
  if (moved > 0)
    console.log("  (sqlite won't shrink on its own — run VACUUM when convenient)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
