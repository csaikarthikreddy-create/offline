import type { LookRoll } from "./design-spec";

/** The vibe library — the poster's front door. A vibe is one tap that sets
 *  the WHOLE look (mode + inks + sheet + face + effect + flair), so hosts
 *  never think in knobs; fine-tune stays as the power-user drawer under it.
 *
 *  Each vibe also carries an `aiPrompt`: when VIBE_AI_BG=1 and a Gemini key
 *  is set, we generate ONE collage background per event (cached forever in
 *  the media store — cost scales with events created, not users or views).
 *  No key / flag off / quota hit → the drawn collage renders. Free by
 *  default at any scale. */

export interface Vibe extends LookRoll {
  id: VibeId;
  label: string;
  /** one-line flavor shown under the chip */
  hint: string;
  /** the image-gen prompt for this vibe's background (no text in image!) */
  aiPrompt: string;
}

export const VIBE_IDS = [
  "discoFever",
  "y2kSleepover",
  "heartbreakClub",
  "sunburn",
  "gameNight",
  "grandpaCore",
  "rooftopHour",
  "afterDark",
  "admitOne",
  "popUp",
  "classico",
  "gallery",
  "dialUp",
  "pointShoot",
  "flyposter",
  "quietFlex",
] as const;
export type VibeId = (typeof VIBE_IDS)[number];

/** THE TREND LIBRARY — swap these lines as the moment moves and every
 *  vibe's backgrounds update with it. (jul '26: polka dots, gingham,
 *  coquette bows, leopard, checkerboard.) */
const TREND = {
  polka: "big polka dot paper scraps",
  gingham: "gingham check paper scraps",
  leopard: "leopard print paper scraps",
  bows: "coquette satin ribbon bows",
  checker: "checkerboard paper strips",
  pearls: "scattered pearls",
  filmstrip: "photo-booth film strips",
  halftone: "halftone newsprint scraps",
};

const BASE_PROMPT =
  "maximalist flat-lay scrapbook collage for a party invite, edge to edge, densely layered and overlapping, real photographed objects cut out on torn paper, washi tape, hard drop shadows, chaotic zine energy, square, absolutely no text, no letters, no words";

export const VIBES: Record<VibeId, Vibe> = {
  discoFever: {
    id: "discoFever",
    label: "disco fever",
    hint: "mirrorball, hot pink, cherry red",
    posterMode: "collage",
    accent: "#FF2D92",
    accentB: "#7C3AED",
    paperTint: "paper",
    titleFont: "dela",
    textEffect: "pop",
    flair: "checker",
    aiPrompt: `${BASE_PROMPT}, disco ball photos, glossy cherries, cassette tapes, red lips cutouts, ${TREND.polka}, ${TREND.checker}, hot pink and black and silver`,
  },
  y2kSleepover: {
    id: "y2kSleepover",
    label: "y2k sleepover",
    hint: "bubblegum, butterflies, flip phones",
    posterMode: "collage",
    accent: "#FF8FAB",
    accentB: "#0EA5E9",
    paperTint: "blush",
    titleFont: "titan",
    textEffect: "outline",
    flair: "scallop",
    aiPrompt: `${BASE_PROMPT}, butterfly photos, flip phones, heart lollipops, ${TREND.gingham}, ${TREND.polka}, ${TREND.bows}, bubblegum pink and sky blue and lilac`,
  },
  heartbreakClub: {
    id: "heartbreakClub",
    label: "heartbreak club",
    hint: "cherry red, scribbled hearts",
    posterMode: "collage",
    accent: "#F43F5E",
    accentB: "#211D17",
    paperTint: "paper",
    titleFont: "shrikhand",
    textEffect: "riso3d",
    flair: "halftone",
    aiPrompt: `${BASE_PROMPT}, scribbled crayon hearts, lipstick kiss marks, torn love letters, ${TREND.pearls}, ${TREND.bows}, lace paper edges, cherry red and black and cream`,
  },
  sunburn: {
    id: "sunburn",
    label: "sunburn",
    hint: "tangerine, pool water, golden hour",
    posterMode: "collage",
    accent: "#FF6B35",
    accentB: "#0891B2",
    paperTint: "peach",
    titleFont: "shrikhand",
    textEffect: "marker",
    flair: "rays",
    aiPrompt: `${BASE_PROMPT}, retro suns, orange slices, pool water photos, ${TREND.gingham}, picnic paper, tangerine and aqua and butter yellow`,
  },
  gameNight: {
    id: "gameNight",
    label: "game night",
    hint: "cobalt, dice, high stakes",
    posterMode: "collage",
    accent: "#2563EB",
    accentB: "#F59E0B",
    paperTint: "sky",
    titleFont: "rubikMono",
    textEffect: "pop",
    flair: "grid",
    aiPrompt: `${BASE_PROMPT}, photographed dice, playing cards, 8 balls, ${TREND.checker}, graph paper scraps, cobalt blue and amber and cream`,
  },
  grandpaCore: {
    id: "grandpaCore",
    label: "grandpa-core",
    hint: "mustard, crosswords, cardigan energy",
    posterMode: "collage",
    accent: "#D97706",
    accentB: "#166534",
    paperTint: "butter",
    titleFont: "bungeeShade",
    textEffect: "marker",
    flair: "grid",
    aiPrompt: `${BASE_PROMPT}, newspaper clippings, postage stamps, tea cup photos, argyle and ${TREND.leopard}, ${TREND.halftone}, mustard and forest green and cream`,
  },
  rooftopHour: {
    id: "rooftopHour",
    label: "rooftop hour",
    hint: "sunset coral, skyline, spritz",
    posterMode: "collage",
    accent: "#FF6B35",
    accentB: "#C81D77",
    paperTint: "peach",
    titleFont: "unbounded",
    textEffect: "glow",
    flair: "rays",
    aiPrompt: `${BASE_PROMPT}, city skyline photo cutouts, spritz glass photos, ${TREND.filmstrip}, sunset paper scraps, coral and magenta and gold`,
  },
  afterDark: {
    id: "afterDark",
    label: "after dark",
    hint: "moody gradient glow, nightlife",
    posterMode: "gradient",
    accent: "#FF3D81",
    accentB: "#7B3DE0",
    paperTint: "paper",
    titleFont: "unbounded",
    textEffect: "glow",
    flair: "none",
    aiPrompt: "", // gradient template is fully code-drawn
  },
  admitOne: {
    id: "admitOne",
    label: "admit one",
    hint: "retro paper ticket, barcode + stamp",
    posterMode: "ticket",
    accent: "#2F4D3A",
    accentB: "#B3402E",
    paperTint: "paper",
    titleFont: "dela",
    textEffect: "pop",
    flair: "none",
    aiPrompt: "", // ticket template is fully code-drawn
  },
  popUp: {
    id: "popUp",
    label: "pop-up",
    hint: "riso starburst, big date",
    posterMode: "starburst",
    accent: "#C1352A",
    accentB: "#E5654B",
    paperTint: "paper",
    titleFont: "dela",
    textEffect: "pop",
    flair: "none",
    aiPrompt: "",
  },
  classico: {
    id: "classico",
    label: "classico",
    hint: "hand-drawn crowd, brush type",
    posterMode: "doodle",
    accent: "#C1352A",
    accentB: "#1c1c18",
    paperTint: "butter",
    titleFont: "shrikhand",
    textEffect: "pop",
    flair: "none",
    aiPrompt: "",
  },
  gallery: {
    id: "gallery",
    label: "gallery",
    hint: "minimal serif, red + blue",
    posterMode: "editorial",
    accent: "#C0392B",
    accentB: "#2E5AAC",
    paperTint: "paper",
    titleFont: "unbounded",
    textEffect: "pop",
    flair: "none",
    aiPrompt: "",
  },
  dialUp: {
    id: "dialUp",
    label: "dial-up",
    hint: "y2k windows dialog, gradient",
    posterMode: "win95",
    accent: "#FF6EC7",
    accentB: "#8A5CF6",
    paperTint: "paper",
    titleFont: "titan",
    textEffect: "pop",
    flair: "none",
    aiPrompt: "",
  },
  pointShoot: {
    id: "pointShoot",
    label: "point & shoot",
    hint: "digicam LCD + date stamp",
    posterMode: "viewfinder",
    accent: "#FF2D92",
    accentB: "#7C3AED",
    paperTint: "paper",
    titleFont: "rubikMono",
    textEffect: "pop",
    flair: "none",
    aiPrompt: "",
  },
  flyposter: {
    id: "flyposter",
    label: "flyposter",
    hint: "street poster, photo + cut-outs",
    posterMode: "silhouette",
    accent: "#2E6BE6",
    accentB: "#141414",
    paperTint: "paper",
    titleFont: "dela",
    textEffect: "pop",
    flair: "none",
    aiPrompt: "",
  },
  quietFlex: {
    id: "quietFlex",
    label: "quiet flex",
    hint: "no art. huge type. be there.",
    posterMode: "type",
    accent: "#211D17",
    accentB: "#FF2D92",
    paperTint: "paper",
    titleFont: "dela",
    textEffect: "pop",
    flair: "none",
    aiPrompt: "", // type mode doesn't take a background
  },
};

export const vibeById = (id: string | null | undefined): Vibe | null =>
  VIBES[id as VibeId] ?? null;

/** Infer the vibe from the host's own words — first keyword hit wins, so
 *  "y2k sleepover" never lands on disco. discoFever is the default party. */
const VIBE_KEYWORDS: [VibeId, string[]][] = [
  ["y2kSleepover", ["y2k", "sleepover", "slumber", "pjs", "pajama", "girls night", "gals", "besties"]],
  ["heartbreakClub", ["heartbreak", "breakup", "anti valentine", "galentine", "situationship", "ex "]],
  ["sunburn", ["pool", "beach", "swim", "picnic", "park", "lake", "tan", "summer"]],
  ["gameNight", ["game", "poker", "trivia", "mario", "chess", "bingo", "tournament", "fifa", "smash"]],
  ["grandpaCore", ["book club", "knit", "crochet", "tea", "crossword", "jazz", "vinyl", "wine and"]],
  ["rooftopHour", ["rooftop", "sundowner", "golden hour", "terrace", "sunset", "spritz", "happy hour"]],
  ["afterDark", ["rave", "techno", "warehouse", "late night", "midnight", "after party", "afters", "surprise"]],
  ["admitOne", ["show", "gig", "concert", "screening", "movie", "premiere", "launch", "opening", "comedy"]],
  ["quietFlex", ["dinner", "networking", "mixer", "salon", "gallery", "listening"]],
  ["discoFever", ["disco", "dance", "rave", "club", "dj", "party", "birthday", "karaoke"]],
];

export function inferVibe(text: string): VibeId {
  const hay = ` ${text.toLowerCase()} `;
  for (const [id, words] of VIBE_KEYWORDS)
    if (words.some((w) => hay.includes(w))) return id;
  return "discoFever";
}
