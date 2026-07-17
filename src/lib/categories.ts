/** The browse taxonomy — Partiful-style categories, offline-flavored.
 *  Client-safe (no db imports): the registry feeds the discover browse cards,
 *  the /c/[category] pages, the agent's create tool, and the keyword
 *  classifier that files WhatsApp-created events automatically. */

export interface Category {
  id: CategoryId;
  label: string;
  blurb: string; // the category page's one-liner, lowercase voice
  image: string; // /api/categories/<id>.png — see public/categories/
  /** the sentence the agent input is prefilled with from the category CTA */
  prompt: string;
  /** classifier hints — first category whose keyword hits wins */
  keywords: string[];
}

export const CATEGORY_IDS = [
  "parties",
  "birthdays",
  "workshops",
  "yoga",
  "sports",
  "more",
] as const;

export type CategoryId = (typeof CATEGORY_IDS)[number];

export const CATEGORIES: Category[] = [
  {
    id: "parties",
    label: "parties",
    blurb: "rooftops, ragers, dinner-that-became-a-party. phones down, obviously.",
    image: "/api/categories/parties.png",
    prompt: "house party saturday night, 30 people, ",
    keywords: [
      "party", "rager", "rooftop", "rave", "dj", "club", "afterparty",
      "pregame", "house party", "block party", "sundowner", "dinner",
      "cookout", "potluck", "brunch", "wine", "karaoke",
    ],
  },
  {
    id: "birthdays",
    label: "birthdays",
    blurb: "another lap around the sun ✶ one shot per guest, cake mandatory.",
    image: "/api/categories/birthdays.png",
    prompt: "birthday party saturday, 20 people, ",
    keywords: ["birthday", "bday", "turning", "cake day", "surprise party"],
  },
  {
    id: "workshops",
    label: "workshops",
    blurb: "make a thing with your hands. leave with proof.",
    image: "/api/categories/workshops.png",
    prompt: "pottery workshop sunday afternoon, 10 people, ",
    keywords: [
      "workshop", "class", "pottery", "knit", "crochet", "paint", "ceramics",
      "cooking class", "baking", "craft", "book club", "writing", "figure drawing",
    ],
  },
  {
    id: "yoga",
    label: "yoga",
    blurb: "breathe in, phones off. the reveal is inner peace (and the album).",
    image: "/api/categories/yoga.png",
    prompt: "sunrise yoga in the park saturday, 15 people, ",
    keywords: [
      "yoga", "meditation", "breathwork", "pilates", "sound bath", "stretch",
      "mindfulness", "vinyasa",
    ],
  },
  {
    id: "sports",
    label: "sports",
    blurb: "pickup games and friendly rivalries. trash talk stays on the field.",
    image: "/api/categories/sports.png",
    prompt: "pickup soccer saturday morning, 14 people, ",
    keywords: [
      "soccer", "football", "basketball", "cricket", "tennis", "pickleball",
      "volleyball", "run club", "hike", "climb", "cycling", "swim", "bowling",
      "golf", "badminton", "pickup",
    ],
  },
  {
    id: "more",
    label: "more ways to go offline",
    blurb: "walks, jams, stargazing, whatever gets people in one room.",
    image: "/api/categories/more.png",
    prompt: "sunset walk this weekend, 10 people, ",
    keywords: [],
  },
];

export const categoryById = (id: string | null | undefined): Category | null =>
  CATEGORIES.find((c) => c.id === id) ?? null;

export const isCategoryId = (id: string): id is CategoryId =>
  CATEGORY_IDS.includes(id as CategoryId);

/** Keyword classifier — files a host's sentence into a category.
 *  Deterministic and cheap; runs on every create (web + whatsapp). */
export function classifyCategory(text: string): CategoryId {
  const hay = ` ${text.toLowerCase()} `;
  for (const c of CATEGORIES) {
    if (c.keywords.some((k) => hay.includes(k))) return c.id;
  }
  return "more";
}
