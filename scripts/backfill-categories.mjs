// One-off: file pre-category events into the browse taxonomy.
// Keyword map mirrors src/lib/categories.ts (kept tiny on purpose — this
// script dies after one run per database; new events classify at create).
// Run: node scripts/backfill-categories.mjs
import { PrismaClient } from "@prisma/client";

const KEYWORDS = {
  birthdays: ["birthday", "bday", "turning", "surprise party"],
  workshops: ["workshop", "class", "pottery", "knit", "paint", "craft", "book club", "bhajan"],
  yoga: ["yoga", "meditation", "breathwork", "pilates", "sound bath"],
  sports: ["soccer", "football", "basketball", "cricket", "tennis", "pickleball", "run club", "walk club", "hike", "climb", "pickup"],
  parties: ["party", "rooftop", "rave", "dj", "sundowner", "dinner", "cookout", "brunch", "game night", "housewarming", "edm"],
};

const classify = (text) => {
  const hay = ` ${text.toLowerCase()} `;
  for (const [cat, words] of Object.entries(KEYWORDS))
    if (words.some((w) => hay.includes(w))) return cat;
  return "more";
};

const db = new PrismaClient();
const events = await db.event.findMany({ select: { id: true, title: true, vibe: true, category: true } });
let moved = 0;
for (const e of events) {
  const cat = classify(`${e.title} ${e.vibe}`);
  if (cat !== e.category) {
    await db.event.update({ where: { id: e.id }, data: { category: cat } });
    console.log(`${e.title} → ${cat}`);
    moved++;
  }
}
console.log(`done: ${moved}/${events.length} recategorized`);
process.exit(0);
