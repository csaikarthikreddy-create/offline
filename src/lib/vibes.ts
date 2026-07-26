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
  "greenNights",
  "dinnerParty",
  "guestCheck",
  "frontPage",
  "mirrorball",
  "oneNightOnly",
  "hotlineBling",
  "bigBlue",
  "queenOfHearts",
  "loveNote",
  "picnicClub",
  "bowCake",
  "sliceSlice",
  "varsityPink",
  "discoParty",
  "coverGirl",
  "coquetteBow",
  "cocktailClock",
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
  greenNights: {
    id: "greenNights",
    label: "green nights",
    hint: "club green, pink line art, match point",
    posterMode: "club",
    accent: "#EAB7C6",
    accentB: "#9BBE2C",
    paperTint: "paper",
    titleFont: "rubikMono",
    textEffect: "pop",
    flair: "none",
    aiPrompt: "",
  },
  dinnerParty: {
    id: "dinnerParty",
    label: "dinner party",
    hint: "cobalt type, cream stock, table doodles",
    posterMode: "receipt",
    accent: "#294D9B",
    accentB: "#E78AB8",
    paperTint: "paper",
    titleFont: "shrikhand",
    textEffect: "pop",
    flair: "none",
    aiPrompt: "",
  },
  guestCheck: {
    id: "guestCheck",
    label: "guest check",
    hint: "diner pad, red marker scrawl",
    posterMode: "receipt",
    accent: "#D0342C",
    accentB: "#26303A",
    paperTint: "paper",
    titleFont: "dela",
    textEffect: "pop",
    flair: "none",
    aiPrompt: "",
  },
  frontPage: {
    id: "frontPage",
    label: "front page",
    hint: "newsprint + martini cheers",
    posterMode: "newspaperCocktail",
    accent: "#B3402E",
    accentB: "#1c1a15",
    paperTint: "paper",
    titleFont: "dela",
    textEffect: "pop",
    flair: "none",
    aiPrompt: "",
  },
  mirrorball: {
    id: "mirrorball",
    label: "mirrorball",
    hint: "gold disco balls, black bow",
    posterMode: "discoCup",
    accent: "#4a4237",
    accentB: "#B8933E",
    paperTint: "paper",
    titleFont: "unbounded",
    textEffect: "pop",
    flair: "none",
    aiPrompt: "",
  },
  oneNightOnly: {
    id: "oneNightOnly",
    label: "one night only",
    hint: "red curtain, hanging discos",
    posterMode: "discoRed",
    accent: "#A32C21",
    accentB: "#EFE4CB",
    paperTint: "paper",
    titleFont: "dela",
    textEffect: "pop",
    flair: "none",
    aiPrompt: "",
  },
  hotlineBling: {
    id: "hotlineBling",
    label: "hotline",
    hint: "cobalt pop, rotary phone",
    posterMode: "hotline",
    accent: "#2247B8",
    accentB: "#F5C518",
    paperTint: "paper",
    titleFont: "titan",
    textEffect: "pop",
    flair: "none",
    aiPrompt: "",
  },
  bigBlue: {
    id: "bigBlue",
    label: "big blue",
    hint: "cobalt tall serif brunch",
    posterMode: "brunchBlue",
    accent: "#2247B8",
    accentB: "#F4EFE3",
    paperTint: "paper",
    titleFont: "dela",
    textEffect: "pop",
    flair: "none",
    aiPrompt: "",
  },
  queenOfHearts: {
    id: "queenOfHearts",
    label: "queen of hearts",
    hint: "playing card, red line art",
    posterMode: "playingCard",
    accent: "#A32C21",
    accentB: "#F5F1E8",
    paperTint: "paper",
    titleFont: "dela",
    textEffect: "pop",
    flair: "none",
    aiPrompt: "",
  },
  loveNote: {
    id: "loveNote",
    label: "love note",
    hint: "butter paper, blue scrawl",
    posterMode: "handwritten",
    accent: "#2B4CC0",
    accentB: "#FAF3C8",
    paperTint: "butter",
    titleFont: "shrikhand",
    textEffect: "marker",
    flair: "none",
    aiPrompt: "",
  },
  picnicClub: {
    id: "picnicClub",
    label: "picnic club",
    hint: "gingham runner, food doodles",
    posterMode: "picnic",
    accent: "#3E5B33",
    accentB: "#C24438",
    paperTint: "paper",
    titleFont: "shrikhand",
    textEffect: "marker",
    flair: "none",
    aiPrompt: "",
  },
  bowCake: {
    id: "bowCake",
    label: "bow cake",
    hint: "blue sketch cake + script",
    posterMode: "cakeSketch",
    accent: "#2B4CC0",
    accentB: "#F3EFE4",
    paperTint: "paper",
    titleFont: "shrikhand",
    textEffect: "pop",
    flair: "none",
    aiPrompt: "",
  },
  sliceSlice: {
    id: "sliceSlice",
    label: "slice slice",
    hint: "ink sketch friends + pizza",
    posterMode: "pizzaSketch",
    accent: "#211D17",
    accentB: "#C24438",
    paperTint: "paper",
    titleFont: "dela",
    textEffect: "pop",
    flair: "none",
    aiPrompt: "",
  },
  varsityPink: {
    id: "varsityPink",
    label: "varsity",
    hint: "green + pink collegiate",
    posterMode: "varsity",
    accent: "#20402F",
    accentB: "#FF6DAE",
    paperTint: "paper",
    titleFont: "dela",
    textEffect: "pop",
    flair: "none",
    aiPrompt: "",
  },
  discoParty: {
    id: "discoParty",
    label: "disco party",
    hint: "70s rainbow, groovy bubble",
    posterMode: "groovy",
    accent: "#E8622A",
    accentB: "#6C4CA6",
    paperTint: "paper",
    titleFont: "dela",
    textEffect: "pop",
    flair: "none",
    aiPrompt: "",
  },
  coverGirl: {
    id: "coverGirl",
    label: "cover girl",
    hint: "vintage magazine collage",
    posterMode: "magazine",
    accent: "#5A1E20",
    accentB: "#EFE7D6",
    paperTint: "paper",
    titleFont: "dela",
    textEffect: "pop",
    flair: "none",
    aiPrompt: "",
  },
  coquetteBow: {
    id: "coquetteBow",
    label: "coquette",
    hint: "grey minimal, bow + pearls",
    posterMode: "coquette",
    accent: "#3a3a38",
    accentB: "#C9A24B",
    paperTint: "paper",
    titleFont: "dela",
    textEffect: "pop",
    flair: "none",
    aiPrompt: "",
  },
  cocktailClock: {
    id: "cocktailClock",
    label: "cocktail o'clock",
    hint: "hand-painted cocktails",
    posterMode: "painted",
    accent: "#E0623E",
    accentB: "#7A8C3A",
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

/** Vibe families — so the picker can lead with "more like this one" instead of
 *  dumping all 34. Each vibe belongs to exactly one mood family. */
export const VIBE_FAMILIES = [
  "party", "y2k", "romance", "summer", "games",
  "sport", "dinner", "editorial", "show", "retro",
] as const;
export type VibeFamily = (typeof VIBE_FAMILIES)[number];

export const VIBE_FAMILY: Record<VibeId, VibeFamily> = {
  discoFever: "party", mirrorball: "party", oneNightOnly: "party", discoParty: "party", afterDark: "party",
  y2kSleepover: "y2k", dialUp: "y2k", pointShoot: "y2k", hotlineBling: "y2k",
  heartbreakClub: "romance", coquetteBow: "romance", loveNote: "romance", bowCake: "romance",
  sunburn: "summer", rooftopHour: "summer", picnicClub: "summer",
  gameNight: "games", queenOfHearts: "games",
  greenNights: "sport", varsityPink: "sport",
  dinnerParty: "dinner", guestCheck: "dinner", frontPage: "dinner", sliceSlice: "dinner", cocktailClock: "dinner", bigBlue: "dinner",
  gallery: "editorial", quietFlex: "editorial", classico: "editorial", coverGirl: "editorial",
  admitOne: "show", popUp: "show", flyposter: "show",
  grandpaCore: "retro",
};

/** Resolve the vibe currently printed on a poster from its saved tokens. The
 *  vibe id isn't persisted, so match posterMode + accent (near-unique together,
 *  since applyVibe writes the vibe's exact accent); fall back to the first
 *  vibe of that mode, then the default party. */
export function resolveVibeId(
  posterMode?: string | null,
  accent?: string | null,
): VibeId {
  if (accent) {
    const a = accent.toLowerCase();
    const exact = VIBE_IDS.find(
      (id) => VIBES[id].posterMode === posterMode && VIBES[id].accent.toLowerCase() === a,
    );
    if (exact) return exact;
  }
  return VIBE_IDS.find((id) => VIBES[id].posterMode === posterMode) ?? "discoFever";
}

/** The picker shortlist: the current vibe first, then its family siblings,
 *  padded with the next vibes so there's always a full couple of rows. The
 *  full library stays one "see all" tap away. */
export function vibeShortlist(current: VibeId, n = 8): VibeId[] {
  const fam = VIBE_FAMILY[current];
  const family = [
    current,
    ...VIBE_IDS.filter((id) => id !== current && VIBE_FAMILY[id] === fam),
  ];
  const rest = VIBE_IDS.filter((id) => !family.includes(id));
  return [...family, ...rest].slice(0, Math.max(n, family.length));
}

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
  ["greenNights", ["tennis", "court", "match point", "green night", "green nights", "club night"]],
  ["dinnerParty", ["dinner", "supper", "potluck", "table", "cookout", "feast"]],
  ["quietFlex", ["networking", "mixer", "salon", "gallery", "listening"]],
  ["discoFever", ["disco", "dance", "rave", "club", "dj", "party", "birthday", "karaoke"]],
];

export function inferVibe(text: string): VibeId {
  const hay = ` ${text.toLowerCase()} `;
  for (const [id, words] of VIBE_KEYWORDS)
    if (words.some((w) => hay.includes(w))) return id;
  return "discoFever";
}
