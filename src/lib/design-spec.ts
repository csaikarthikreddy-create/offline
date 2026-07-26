import { z } from "zod";
import { posterMotifs, type ThemeId } from "./poster-art";
import {
  TEXT_EFFECT_IDS,
  TITLE_FONT_IDS,
  type TextEffectId,
  type TitleFontId,
} from "./poster-fonts";

/** Dynamic invite generation, the non-diffusion way:
 *  free text → LLM EXTRACTION (structured json, not pixels) → template system.
 *  Gemini 2.5 Flash classifies the host's sentence into a DesignSpec; the
 *  spec swaps palette tokens + layout variant on the pre-designed SVG poster;
 *  next/og renders it to a real PNG (crisp text, nothing hallucinated).
 *  No key / call fails → deterministic keyword extraction. Same spec shape
 *  either way, so downstream never knows which path ran. */

// ---------- the template system's swappable tokens ----------

/** Paper stays light and ink stays ink (the design law: 2–3 inks + grain).
 *  A palette only swaps the two accent inks. Pairs derived from the
 *  ui-ux-pro-max color directions already grounding the style packs. */
export const PALETTES = {
  riso: { accent: "#E11D48", accentB: "#2563EB", label: "riso rose+blue" },
  sunset: { accent: "#FF6B35", accentB: "#C81D77", label: "sunset coral" },
  pool: { accent: "#0891B2", accentB: "#FF2D92", label: "pool cyan" },
  citrus: { accent: "#EA580C", accentB: "#16A34A", label: "citrus" },
  neon: { accent: "#FF2D92", accentB: "#7C3AED", label: "neon flash" },
  cobalt: { accent: "#1D4ED8", accentB: "#F59E0B", label: "cobalt+amber" },
  forest: { accent: "#166534", accentB: "#EA580C", label: "forest+ember" },
  noir: { accent: "#0A0A0A", accentB: "#FF2D92", label: "noir" },
  mustard: { accent: "#D97706", accentB: "#4338CA", label: "mustard+indigo" },
  grape: { accent: "#7C3AED", accentB: "#65A30D", label: "grape+lime" },
  /* fresh drops — posters get to leave the brand palette */
  butter: { accent: "#E8B90B", accentB: "#FF2D92", label: "butter+flash" },
  blueRazz: { accent: "#0EA5E9", accentB: "#F43F5E", label: "blue razz" },
  acid: { accent: "#7CB518", accentB: "#7C3AED", label: "acid grape" },
} as const;

/** Curated fresh-ink pool — y2k/gen-z territory only. Used by the shuffle
 *  and as the fallback extractor's paint box; gemini may pick ANY hex, the
 *  pool just defines the taste it's prompted toward. */
export const FRESH_INKS = [
  "#FF2D92", // hot pink
  "#FF6B35", // tangerine
  "#E8B90B", // butter
  "#7CB518", // acid green
  "#00C2A8", // aqua
  "#0EA5E9", // sky blue
  "#2563EB", // cobalt
  "#7C3AED", // grape
  "#F43F5E", // cherry
  "#FF8FAB", // bubblegum
  "#B57BFF", // lilac pop
  "#F97316", // orange soda
] as const;

/** Everyone gets a color minted with their handle — hash into the fresh
 *  pool. "i'm acid green" is identity with zero curation. */
export function personalInk(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) | 0;
  return FRESH_INKS[Math.abs(h) % FRESH_INKS.length];
}

/** Inks must read on light paper — reject anything too pale. */
export function readableInk(hex: string | undefined): string | null {
  if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex)) return null;
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return lum > 0.78 ? null : hex.toUpperCase();
}

/** One roll of the dice: a full fresh look. Pure — runs on either side,
 *  so the client can preview a roll before committing it. */
export interface LookRoll {
  accent: string;
  accentB: string;
  paperTint: PaperTintId;
  titleFont: TitleFontId;
  textEffect: TextEffectId;
  flair: FlairId;
  posterMode: PosterMode;
}

export function rollLook(): LookRoll {
  const pick = <T,>(arr: readonly T[]): T =>
    arr[Math.floor(Math.random() * arr.length)];
  const i = Math.floor(Math.random() * FRESH_INKS.length);
  // second ink: a different slot, at least a third of the wheel away
  const j =
    (i + 4 + Math.floor(Math.random() * (FRESH_INKS.length - 8))) %
    FRESH_INKS.length;
  // classic is the safe center; collage/type turn up now and then so a
  // shuffle can surprise, but the drawn flyer stays the most likely roll
  const mode = pick([
    "collage",
    "collage",
    "classic",
    "type",
    "gradient",
    "ticket",
    "club",
    "receipt",
    "brunchBlue",
    "newspaperCocktail",
    "discoCup",
    "playingCard",
    "hotline",
    "cakeSketch",
    "pizzaSketch",
    "picnic",
  ] as const);
  return {
    accent: FRESH_INKS[i],
    accentB: FRESH_INKS[j],
    paperTint: pick(PAPER_TINT_IDS),
    titleFont: pick(TITLE_FONT_IDS),
    textEffect: pick(TEXT_EFFECT_IDS),
    flair: pick(["rays", "checker", "halftone", "scallop", "grid", "none"] as const),
    posterMode: mode,
  };
}

/** Poster paper tints — the sheet itself gets a color now, not just the inks. */
export const PAPER_TINTS = {
  paper: { hex: "#FAF5E9", label: "cream" },
  butter: { hex: "#FBF0C0", label: "butter" },
  blush: { hex: "#FFE9F2", label: "blush" },
  mint: { hex: "#E7F7EC", label: "mint" },
  lilac: { hex: "#F0EAFF", label: "lilac" },
  sky: { hex: "#E8F3FF", label: "sky" },
  peach: { hex: "#FFE8D6", label: "peach" },
  pistachio: { hex: "#EAF7DC", label: "pistachio" },
} as const;

export type PaperTintId = keyof typeof PAPER_TINTS;
export const PAPER_TINT_IDS = Object.keys(PAPER_TINTS) as PaperTintId[];

/** How the whole sheet is composed — the biggest lever there is.
 *  classic: the drawn flyer (art + title + logistics card, today's default).
 *  collage: chaotic cut-out scrapbook — torn paper, tape, ransom scraps,
 *           dense stickers. handmade energy in an AI-clean world.
 *  type:    no art at all. one enormous headline on a tinted sheet, logistics
 *           whispered at the foot. the confident quiet flex. */
export const POSTER_MODES = {
  classic: { label: "classic" },
  collage: { label: "collage" },
  type: { label: "big type" },
  // fully code-drawn templates — no image gen, instant + deterministic
  gradient: { label: "gradient" },
  ticket: { label: "ticket" },
  starburst: { label: "starburst" },
  doodle: { label: "doodle" },
  editorial: { label: "editorial" },
  win95: { label: "dial-up" },
  viewfinder: { label: "point & shoot" },
  silhouette: { label: "flyposter" },
  handwritten: { label: "handwritten" },
  receipt: { label: "guest check" },
  discoRed: { label: "one night only" },
  club: { label: "country club" },
  brunchBlue: { label: "blue brunch" },
  newspaperCocktail: { label: "newspaper" },
  discoCup: { label: "disco cup" },
  playingCard: { label: "queen card" },
  hotline: { label: "hotline" },
  cakeSketch: { label: "cake sketch" },
  pizzaSketch: { label: "pizza sketch" },
  picnic: { label: "picnic" },
  varsity: { label: "varsity" },
  groovy: { label: "groovy" },
  magazine: { label: "magazine" },
  coquette: { label: "coquette" },
  painted: { label: "painted" },
} as const;
export type PosterMode = keyof typeof POSTER_MODES;
export const POSTER_MODE_IDS = Object.keys(POSTER_MODES) as PosterMode[];

/** Big background flourish behind everything — the "extra" layer. */
export const FLAIR_IDS = [
  "auto",
  "rays",
  "checker",
  "halftone",
  "scallop",
  "grid",
  "none",
] as const;
export type FlairId = (typeof FLAIR_IDS)[number];

export type PaletteId = keyof typeof PALETTES;
export const PALETTE_IDS = Object.keys(PALETTES) as PaletteId[];

export const DesignSpecSchema = z.object({
  eventType: z.string().max(24), // birthday | dinner | rave | mixer | ...
  mood: z.string().max(24), // warm | electric | cozy | chaotic | ...
  formality: z.enum(["casual", "dressy", "chaotic"]),
  colorDirection: z.string().max(40), // advisory, e.g. "sunset coral"
  paletteId: z.enum(PALETTE_IDS as [PaletteId, ...PaletteId[]]),
  layout: z.enum(["auto", "centered", "spread"]),
  vibeWords: z.array(z.string().max(16)).max(3),
  /* optional so specs saved before these existed still parse */
  titleFont: z
    .enum(TITLE_FONT_IDS as [TitleFontId, ...TitleFontId[]])
    .optional(),
  textEffect: z
    .enum(TEXT_EFFECT_IDS as [TextEffectId, ...TextEffectId[]])
    .optional(),
  paperTint: z
    .enum(PAPER_TINT_IDS as [PaperTintId, ...PaperTintId[]])
    .optional(),
  flair: z.enum(FLAIR_IDS).optional(),
  posterMode: z
    .enum(POSTER_MODE_IDS as [PosterMode, ...PosterMode[]])
    .optional(),
  /* free inks — any fresh hex the vibe calls for; paletteId is the fallback */
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  accentB: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
});

export type DesignSpec = z.infer<typeof DesignSpecSchema>;

/** The two inks a poster paints with: free hexes when the spec has them
 *  (and they pass the readability gate), else the named palette pair. */
export const paletteFor = (spec: DesignSpec | null | undefined) => {
  if (!spec) return null;
  const named = PALETTES[spec.paletteId] ?? PALETTES.riso;
  return {
    accent: readableInk(spec.accent) ?? named.accent,
    accentB: readableInk(spec.accentB) ?? named.accentB,
  };
};

export function parseDesignSpec(json: string | null | undefined): DesignSpec | null {
  if (!json) return null;
  try {
    return DesignSpecSchema.parse(JSON.parse(json));
  } catch {
    return null;
  }
}

// ---------- path 1: gemini 2.5 flash extraction ----------

// extraction is cheap classification — lite is fast and dodges flash's 503 spikes
const GEMINI_MODEL = process.env.DESIGN_LLM_MODEL ?? "gemini-flash-lite-latest";

const EXTRACTION_PROMPT = (text: string) => `You are the art director for a
lowercase, ink-on-paper party invite product. Extract design parameters from
the host's event description. Do not invent details; infer tastefully.

palettes: ${PALETTE_IDS.join(", ")} (the fallback family — pick the closest one)
accent + accentB: the REAL ink choice — any two hex colors that match the vibe.
stay fresh: gen-z / y2k territory (hot pink, tangerine, butter yellow, acid green,
aqua, cobalt, grape, cherry, bubblegum, lilac). saturated and juicy, never muddy,
corporate, navy, brown, or pale pastel — both must read as ink on light paper.
layouts: auto (let the template decide), centered (one big motif), spread (motifs at corners)
title fonts: dela (chunky default), bungeeShade (3d gig flyer), rubikMono (blocky y2k), unbounded (round futurist), shrikhand (juicy retro, desi weddings + disco), titan (bubble cartoon), bungee (block letters), glitch (corrupted y2k)
text effects: pop (hard offset shadow, zine), glow (neon halo, night), outline (hollow sticker letters, playful), riso3d (stacked misprint layers), marker (highlighter swipe under the words)
paper tints: ${PAPER_TINT_IDS.join(", ")} (the sheet color — butter/peach for warm, blush/lilac for cute, mint/sky/pistachio for fresh, paper for stark)
flair: rays (sunburst corner), checker (checkerboard rails), halftone (dot fade), scallop (scalloped border, bakery-cute), grid (notebook grid, diy zine), none (quiet), auto (let the template pick)
posterMode: collage (chaotic torn-paper scrapbook — cream stock, tape, ransom cut-out letters + dense stickers; THE DEFAULT for parties, birthdays, kickbacks, house parties, girls' night, most social nights), type (NO art, one giant headline on a tinted sheet; pick for confident/minimal/word-driven nights — "rooftop. saturday. be there."), gradient (dreamy dark blurred-gradient glow with clean modern type; pick for nightlife, raves, clubs, late-night, surprise parties, moody/electric vibes), ticket (retro paper admission ticket with perforation + barcode + stamp; pick for shows, screenings, gigs, launches, anything that wants a polished "admit one" feel), club (dark green club poster with pink line-art glass/chair/hand; pick for tennis, screenings, court nights, country-club-ish hangs), receipt (cream dinner-party poster with cobalt retro type, green bottle/plate art, and pink accents; pick for dinners, supper clubs, potlucks, table hangs), classic (clean drawn flyer with art + logistics card). Default to collage unless the vibe is clearly minimal (type), nightlife (gradient), event-ticket (ticket), tennis/club (club), or dinner/table (receipt).

host's description:
"""${text.slice(0, 500)}"""

Return JSON only.`;

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    eventType: { type: "STRING" },
    mood: { type: "STRING" },
    formality: { type: "STRING", enum: ["casual", "dressy", "chaotic"] },
    colorDirection: { type: "STRING" },
    paletteId: { type: "STRING", enum: PALETTE_IDS },
    layout: { type: "STRING", enum: ["auto", "centered", "spread"] },
    vibeWords: { type: "ARRAY", items: { type: "STRING" }, maxItems: 3 },
    titleFont: { type: "STRING", enum: TITLE_FONT_IDS },
    textEffect: { type: "STRING", enum: TEXT_EFFECT_IDS },
    paperTint: { type: "STRING", enum: PAPER_TINT_IDS },
    flair: { type: "STRING", enum: FLAIR_IDS },
    posterMode: { type: "STRING", enum: POSTER_MODE_IDS },
    accent: { type: "STRING" },
    accentB: { type: "STRING" },
  },
  required: ["eventType", "mood", "formality", "colorDirection", "paletteId", "layout", "vibeWords", "titleFont", "textEffect", "paperTint", "flair", "posterMode", "accent", "accentB"],
} as const;

async function extractWithGemini(text: string): Promise<DesignSpec> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("no GEMINI_API_KEY");

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
    {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ parts: [{ text: EXTRACTION_PROMPT(text) }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: RESPONSE_SCHEMA,
          temperature: 0.4,
        },
      }),
      signal: AbortSignal.timeout(15000),
    },
  );
  if (!res.ok) throw new Error(`gemini ${res.status}: ${await res.text()}`);

  const body = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const raw = body.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!raw) throw new Error("gemini returned no text");
  const obj = JSON.parse(raw) as Record<string, unknown>;
  // a malformed or unreadable ink shouldn't sink the whole spec — drop it
  // and let paletteFor fall back to the named palette
  if (!readableInk(obj.accent as string | undefined)) delete obj.accent;
  if (!readableInk(obj.accentB as string | undefined)) delete obj.accentB;
  return DesignSpecSchema.parse(obj);
}

// ---------- path 2: deterministic keyword fallback ----------

const THEME_PALETTE: Record<ThemeId, PaletteId> = {
  sunset: "sunset",
  rooftop: "sunset",
  pool: "pool",
  music: "neon",
  food: "citrus",
  game: "cobalt",
  network: "mustard",
  film: "noir",
  party: "riso",
  default: "riso",
};

const THEME_MOOD: Partial<Record<ThemeId, string>> = {
  sunset: "golden",
  music: "electric",
  food: "cozy",
  game: "competitive",
  network: "sharp",
  film: "hushed",
  pool: "loose",
};

function extractFallback(text: string): DesignSpec {
  const motifs = posterMotifs(text, text, "");
  const theme = motifs.themes[0] ?? "default";
  return {
    eventType: theme === "default" ? "party" : theme,
    mood: THEME_MOOD[theme] ?? "warm",
    formality: /black tie|formal|gala|dress/i.test(text) ? "dressy" : "casual",
    colorDirection: PALETTES[THEME_PALETTE[theme]].label,
    paletteId: THEME_PALETTE[theme],
    layout: "auto",
    vibeWords: [],
    // scrapbook collage is the house style; only the buttoned-up themes
    // (networking, film screenings) fall back to the clean flyer
    posterMode: /dinner|supper|potluck|feast/i.test(text)
      ? "receipt"
      : /tennis|court|match point|country club|green night/i.test(text)
        ? "club"
        : theme === "network" || theme === "film"
          ? "classic"
          : "collage",
  };
}

// ---------- the one entry point ----------

/** Sentence in, DesignSpec out. Never throws — worst case is the
 *  deterministic fallback, so event creation can always proceed. */
export async function extractDesignSpec(text: string): Promise<DesignSpec> {
  if (process.env.GEMINI_API_KEY) {
    try {
      return await extractWithGemini(text);
    } catch (err) {
      console.error("[design-spec] gemini extraction failed, using fallback", err);
    }
  }
  return extractFallback(text);
}
