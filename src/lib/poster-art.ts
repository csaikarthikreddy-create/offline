/** Infer poster motifs from what the night is + where it is.
 *  deterministic, instant, no AI — keyword reads on title, vibe, address. */

export type ThemeId =
  | "game"
  | "rooftop"
  | "sunset"
  | "music"
  | "food"
  | "party"
  | "network"
  | "film"
  | "pool"
  | "default";

export type PlaceId =
  | "pittsburgh"
  | "nyc"
  | "la"
  | "chicago"
  | "austin"
  | "philadelphia"
  | "sf"
  | "generic";

export interface PosterMotifs {
  themes: ThemeId[];
  place: { id: PlaceId; label: string } | null;
}

const THEME_RULES: { id: ThemeId; words: string[] }[] = [
  { id: "game", words: ["game", "board", "trivia", "poker", "chess", "mario", "smash", "lan"] },
  { id: "rooftop", words: ["roof", "rooftop", "terrace", "penthouse", "skyline"] },
  { id: "sunset", words: ["sun", "sundown", "sunset", "golden", "dusk", "sundowner"] },
  { id: "music", words: ["dj", "music", "rave", "concert", "vinyl", "playlist", "karaoke", "jam"] },
  { id: "food", words: ["dinner", "brunch", "cookout", "potluck", "taco", "pizza", "wine", "tasting", "byob"] },
  { id: "party", words: ["birthday", "bday", "block party", "house party", "pregame", "afterparty"] },
  { id: "network", words: ["network", "mixer", "meetup", "founder", "coffee chat"] },
  { id: "film", words: ["movie", "film", "watch", "screening", "cinema", "marathon"] },
  { id: "pool", words: ["pool", "swim", "hot tub", "beach", "lake"] },
];

const PLACE_RULES: { id: PlaceId; label: string; words: string[] }[] = [
  {
    id: "pittsburgh",
    label: "pittsburgh",
    words: [
      "pittsburgh", "pgh", "pitt", "oakland", "shadyside", "lawrenceville",
      "squirrel hill", "south side", "strip district", "forbes", "fifth ave",
      "cmu", "carnegie", "heinz", "point state", "north shore", "bloomfield",
      "garfield", "east liberty", "homestead", "mount washington",
    ],
  },
  {
    id: "nyc",
    label: "nyc",
    words: ["new york", "nyc", "brooklyn", "manhattan", "queens", "williamsburg", "soho", "les"],
  },
  {
    id: "la",
    label: "la",
    words: ["los angeles", " la ", "hollywood", "silver lake", "venice beach", "weho"],
  },
  {
    id: "chicago",
    label: "chicago",
    words: ["chicago", "chi", "wicker", "logan square", "wrigley", "lake michigan"],
  },
  {
    id: "austin",
    label: "austin",
    words: ["austin", "atx", "6th street", "east austin"],
  },
  {
    id: "philadelphia",
    label: "philly",
    words: ["philadelphia", "philly", "fishtown", "rittenhouse"],
  },
  {
    id: "sf",
    label: "sf",
    words: ["san francisco", " sf ", "mission", "soma", "bay area"],
  },
];

function haystack(title: string, vibe: string, address?: string) {
  return `${title} ${vibe} ${address ?? ""}`.toLowerCase();
}

export function inferThemes(title: string, vibe: string, address?: string): ThemeId[] {
  const s = haystack(title, vibe, address);
  const hits = THEME_RULES.filter((r) => r.words.some((w) => s.includes(w))).map(
    (r) => r.id,
  );
  return hits.length ? hits.slice(0, 2) : ["default"];
}

export function inferPlace(
  title: string,
  vibe: string,
  address?: string,
): { id: PlaceId; label: string } | null {
  const s = haystack(title, vibe, address);
  for (const p of PLACE_RULES) {
    if (p.words.some((w) => s.includes(w))) {
      return { id: p.id, label: p.label };
    }
  }
  if (address?.trim()) {
    const parts = address
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
    const city = parts[parts.length - 1];
    if (city && city.length > 1 && city.length < 28) {
      return { id: "generic", label: city.toLowerCase() };
    }
  }
  return null;
}

/** first line of address — neighborhood or venue, for the poster */
export function shortVenue(address?: string): string | null {
  if (!address?.trim()) return null;
  const line = address.split(/[\n,]/)[0]?.trim();
  return line && line.length < 48 ? line.toLowerCase() : null;
}

export function posterMotifs(
  title: string,
  vibe: string,
  locationHint?: string,
): PosterMotifs {
  return {
    themes: inferThemes(title, vibe, locationHint),
    place: inferPlace(title, vibe, locationHint),
  };
}

/** stable float offset per poster */
export function motifPhase(seed: string, i: number) {
  let h = 0;
  const s = `${seed}:${i}`;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 3432918353);
  return ((h >>> 0) % 100) / 100;
}
