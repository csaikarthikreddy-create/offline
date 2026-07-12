import { z } from "zod";
import { posterMotifs, type ThemeId } from "./poster-art";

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
} as const;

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
});

export type DesignSpec = z.infer<typeof DesignSpecSchema>;

export const paletteFor = (spec: DesignSpec | null | undefined) =>
  spec ? PALETTES[spec.paletteId] ?? null : null;

export function parseDesignSpec(json: string | null | undefined): DesignSpec | null {
  if (!json) return null;
  try {
    return DesignSpecSchema.parse(JSON.parse(json));
  } catch {
    return null;
  }
}

// ---------- path 1: gemini 2.5 flash extraction ----------

const GEMINI_MODEL = process.env.DESIGN_LLM_MODEL ?? "gemini-2.5-flash";

const EXTRACTION_PROMPT = (text: string) => `You are the art director for a
lowercase, ink-on-paper party invite product. Extract design parameters from
the host's event description. Do not invent details; infer tastefully.

palettes: ${PALETTE_IDS.join(", ")}
layouts: auto (let the template decide), centered (one big motif), spread (motifs at corners)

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
  },
  required: ["eventType", "mood", "formality", "colorDirection", "paletteId", "layout", "vibeWords"],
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
      signal: AbortSignal.timeout(8000),
    },
  );
  if (!res.ok) throw new Error(`gemini ${res.status}: ${await res.text()}`);

  const body = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const raw = body.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!raw) throw new Error("gemini returned no text");
  return DesignSpecSchema.parse(JSON.parse(raw));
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
