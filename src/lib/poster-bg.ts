import { db } from "./db";
import { vibeById } from "./vibes";

/** AI collage backgrounds — the optional photo-real layer under the drawn
 *  poster. Cost model: ONE image per event, generated when the host picks a
 *  vibe, cached forever in the media store (~$0.04/image paid, $0 on the
 *  free tier). Views, shares and previews never touch the API.
 *
 *  Gated twice: VIBE_AI_BG=1 AND a GEMINI_API_KEY. Anything fails → the
 *  drawn collage renders and nobody sees an error. */

const IMAGE_MODEL = process.env.VIBE_AI_MODEL ?? "gemini-2.5-flash-image";

/** pollinations.ai is keyless, so the flag alone turns backgrounds on;
 *  a gemini key upgrades the provider when its quota allows */
export const aiBgEnabled = () => process.env.VIBE_AI_BG === "1";

/** premium path — gemini native image gen (needs billing on the key) */
async function genGemini(prompt: string): Promise<string | null> {
  if (!process.env.GEMINI_API_KEY) return null;
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${IMAGE_MODEL}:generateContent`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": process.env.GEMINI_API_KEY,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseModalities: ["IMAGE"] },
      }),
      signal: AbortSignal.timeout(45000),
    },
  );
  if (!res.ok) throw new Error(`gemini image ${res.status}`);
  const body = (await res.json()) as {
    candidates?: {
      content?: { parts?: { inlineData?: { mimeType?: string; data?: string } }[] };
    }[];
  };
  const img = body.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)
    ?.inlineData;
  if (!img?.data) throw new Error("no image in response");
  return `data:${img.mimeType ?? "image/png"};base64,${img.data}`;
}

/** free path — pollinations.ai, keyless. seed keeps a vibe's look stable
 *  per event; nologo strips the watermark. */
async function genPollinations(prompt: string, seed: number): Promise<string> {
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=720&height=720&nologo=true&seed=${seed}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(90000) });
  if (!res.ok) throw new Error(`pollinations ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 5000) throw new Error("pollinations returned junk");
  return `data:${res.headers.get("content-type") ?? "image/jpeg"};base64,${buf.toString("base64")}`;
}

/** Generate + store the background for an event's vibe. Tries the premium
 *  provider, falls to the free one, never throws — worst case the drawn
 *  collage renders and nobody sees an error. */
export async function generatePosterBg(
  eventId: string,
  vibeId: string,
): Promise<boolean> {
  if (!aiBgEnabled()) return false;
  const vibe = vibeById(vibeId);
  if (!vibe?.aiPrompt) return false;

  try {
    let dataUrl: string | null = null;
    try {
      dataUrl = await genGemini(vibe.aiPrompt);
    } catch {
      // quota/billing — the free provider takes it
    }
    if (!dataUrl) {
      // fresh seed every print — tapping the vibe again IS the reroll for
      // a background you don't love
      dataUrl = await genPollinations(
        vibe.aiPrompt,
        Math.floor(Math.random() * 100000),
      );
    }

    const { saveMedia } = await import("./storage");
    // timestamped key → a reroll gets a NEW url, so no browser or CDN cache
    // can pin the old background to the page
    const ref = await saveMedia("bgs", `${eventId}-${vibeId}-${Date.now()}`, dataUrl);
    await db.event.update({ where: { id: eventId }, data: { posterBgRef: ref } });
    return true;
  } catch (err) {
    console.warn("[poster-bg] generation failed (drawn collage renders)", err);
    return false;
  }
}
