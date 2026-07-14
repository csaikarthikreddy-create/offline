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
  | "miami"
  | "seattle"
  | "dc"
  | "boston"
  | "denver"
  | "delhi"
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
  {
    id: "miami",
    label: "miami",
    words: ["miami", "south beach", "wynwood", "brickell"],
  },
  {
    id: "seattle",
    label: "seattle",
    words: ["seattle", "capitol hill", "ballard", "fremont", "puget"],
  },
  {
    id: "dc",
    label: "dc",
    words: ["washington dc", " dc ", "georgetown", "adams morgan", "dupont"],
  },
  {
    id: "boston",
    label: "boston",
    words: ["boston", "cambridge", "somerville", "allston", "fenway"],
  },
  {
    id: "denver",
    label: "denver",
    words: ["denver", "boulder", "rino", "lodo"],
  },
  {
    id: "delhi",
    label: "delhi",
    words: [
      "delhi", "new delhi", "gurgaon", "gurugram", "noida", "hauz khas",
      "connaught", "saket", "vasant kunj", "india gate", "south delhi",
    ],
  },
  /* more india — arch monument reads for mumbai's gateway; goa gets the
     palm+beach; the rest get the label chip + default motif */
  {
    id: "delhi",
    label: "mumbai",
    words: ["mumbai", "bombay", "bandra", "andheri", "juhu", "colaba", "powai", "worli"],
  },
  {
    id: "miami",
    label: "goa",
    words: ["goa", "panjim", "anjuna", "baga", "vagator", "candolim"],
  },
  {
    id: "generic",
    label: "bangalore",
    words: ["bangalore", "bengaluru", "koramangala", "indiranagar", "hsr layout", "whitefield"],
  },
  { id: "generic", label: "hyderabad", words: ["hyderabad", "gachibowli", "jubilee hills", "banjara"] },
  { id: "generic", label: "chennai", words: ["chennai", "madras", "besant nagar", "adyar"] },
  { id: "generic", label: "kolkata", words: ["kolkata", "calcutta", "park street", "salt lake city kolkata"] },
  { id: "generic", label: "pune", words: ["pune", "koregaon park", "viman nagar"] },
  { id: "generic", label: "jaipur", words: ["jaipur", "pink city"] },
  /* more us — texas + nashville share the lone-star guitar, coasts share
     the palm/rain, the rest get the label chip */
  { id: "austin", label: "nashville", words: ["nashville", "east nashville", "broadway nashville"] },
  { id: "austin", label: "dallas", words: ["dallas", "deep ellum", "uptown dallas"] },
  { id: "austin", label: "houston", words: ["houston", "montrose", "heights houston"] },
  { id: "miami", label: "san diego", words: ["san diego", "pacific beach", "gaslamp", "la jolla"] },
  { id: "seattle", label: "portland", words: ["portland", "pdx", "alberta arts"] },
  { id: "austin", label: "new orleans", words: ["new orleans", "nola", "french quarter", "bywater"] },
  { id: "generic", label: "atlanta", words: ["atlanta", " atl ", "midtown atlanta", "east atlanta"] },
  { id: "generic", label: "phoenix", words: ["phoenix", "scottsdale", "tempe"] },
  { id: "generic", label: "minneapolis", words: ["minneapolis", "st paul", "uptown minneapolis"] },
  { id: "generic", label: "detroit", words: ["detroit", "corktown", "midtown detroit"] },
  { id: "generic", label: "vegas", words: ["las vegas", "vegas", "the strip"] },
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
