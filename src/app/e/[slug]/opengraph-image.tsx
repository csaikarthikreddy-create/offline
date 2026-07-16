import { ImageResponse } from "next/og";
import { readFile } from "fs/promises";
import path from "path";
import { getEventBySlug } from "@/lib/services";
import { daypart } from "@/lib/daypart";
import { paletteFor, parseDesignSpec, PAPER_TINTS } from "@/lib/design-spec";
import { packFor } from "@/lib/stylepacks";
import type { TitleFontId, TextEffectId } from "@/lib/poster-fonts";

/** The link preview IS the poster — same DesignSpec tokens as the live SVG:
 *  the event's title font, text effect, paper tint, flair, and free inks.
 *  Satori can't run SVG filters, so effects/flairs are approximated with
 *  text-shadow and plain boxes — same ink, same vibe, zero drift. */

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "the invite";

const INK = "#0A0A0A";
const FLASH = "#FF2D92";

const font = (file: string) =>
  readFile(path.join(process.cwd(), "src/assets/fonts", file));

/** fontId → ttf on disk. unbounded ships variable-only; dela stands in. */
const FONT_FILES: Record<TitleFontId, { file: string; name: string }> = {
  dela: { file: "DelaGothicOne-Regular.ttf", name: "Title" },
  bungeeShade: { file: "BungeeShade-Regular.ttf", name: "Title" },
  rubikMono: { file: "RubikMonoOne-Regular.ttf", name: "Title" },
  unbounded: { file: "DelaGothicOne-Regular.ttf", name: "Title" },
  shrikhand: { file: "Shrikhand-Regular.ttf", name: "Title" },
  titan: { file: "TitanOne-Regular.ttf", name: "Title" },
  bungee: { file: "Bungee-Regular.ttf", name: "Title" },
  glitch: { file: "RubikGlitch-Regular.ttf", name: "Title" },
};

const effectShadow = (fx: TextEffectId | undefined, accent: string, accentB: string) => {
  switch (fx) {
    case "glow":
      return `0 0 18px ${accent}99`;
    case "riso3d":
      return `4px 4px 0 ${accent}, 8px 8px 0 ${accentB}`;
    case "outline":
    case "pop":
    case "marker":
    default:
      return `5px 5px 0 ${accent}`;
  }
};

const fmtWhen = (d: Date) =>
  `${d
    .toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })
    .toLowerCase()} · ${d
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    .toLowerCase()
    .replace(" ", "")}`;

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);

  // private nights unfurl to a closed door — no title, no poster capture
  // (the host's capture can carry the address)
  if (event?.visibility === "private") {
    const dela = await font("DelaGothicOne-Regular.ttf");
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "#FAFAFA",
            color: INK,
            border: `14px solid ${INK}`,
          }}
        >
          <div style={{ display: "flex", fontFamily: "Title", fontSize: 72 }}>
            a private night
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 28,
              fontFamily: "Title",
              fontSize: 28,
              color: FLASH,
            }}
          >
            ✶ offline ✶ the invite is the key ✶
          </div>
        </div>
      ),
      { ...size, fonts: [{ name: "Title", data: dela, weight: 400 as const }] },
    );
  }

  // the real thing: the host's upload, else their browser's exact capture
  const cardRef = event?.customPosterRef ?? event?.posterCardRef;
  if (cardRef) {
    try {
      const { readMedia } = await import("@/lib/storage");
      const { buf, mime } = await readMedia(cardRef);
      return new Response(new Uint8Array(buf), {
        headers: { "Content-Type": mime, "Cache-Control": "public, max-age=300" },
      });
    } catch {
      /* stale ref — fall through to the drawn template */
    }
  }
  const spec = event ? parseDesignSpec(event.designSpec) : null;
  const pack = event ? packFor(event.stylePack) : null;

  const fontId: TitleFontId = spec?.titleFont ?? "dela";
  const [titleFont, orbitron] = await Promise.all([
    font(FONT_FILES[fontId].file).catch(() => font("DelaGothicOne-Regular.ttf")),
    font("Orbitron-Bold.ttf"),
  ]);

  const accent = paletteFor(spec)?.accent ?? pack?.inkA ?? FLASH;
  const accentB = paletteFor(spec)?.accentB ?? pack?.inkB ?? INK;
  const sheet = PAPER_TINTS[spec?.paperTint ?? "paper"].hex;
  const flair = spec?.flair && spec.flair !== "auto" ? spec.flair : "none";

  const title = event?.title ?? "offline";
  const inCount = event
    ? event.rsvps.filter((r) => r.status === "in" && r.userId !== event.hostId)
        .length
    : 0;
  const spotsLeft = event ? Math.max(0, event.capacity - inCount) : 0;
  const vibeWords = event?.vibe
    ? event.vibe.split(",").map((w) => w.trim()).filter(Boolean).slice(0, 3)
    : [];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: sheet,
          backgroundImage: `linear-gradient(115deg, ${accent}14 0%, ${sheet}00 45%, ${accentB}12 100%)`,
          padding: 56,
          position: "relative",
        }}
      >
        {/* flair approximations — same ink, satori-safe geometry */}
        {flair === "checker" &&
          Array.from({ length: 18 }, (_, i) => (
            <div
              key={`c${i}`}
              style={{
                position: "absolute",
                display: "flex",
                width: 35,
                height: 35,
                ...(i < 9
                  ? { left: 0, top: i * 70 }
                  : { right: 0, top: (i - 9) * 70 + 35 }),
                background: i % 2 ? accent : INK,
                opacity: 0.75,
              }}
            />
          ))}
        {flair === "scallop" &&
          Array.from({ length: 16 }, (_, i) => (
            <div
              key={`s${i}`}
              style={{
                position: "absolute",
                display: "flex",
                width: 76,
                height: 76,
                borderRadius: 76,
                top: -38,
                left: i * 76,
                background: i % 2 ? accent : accentB,
                opacity: 0.85,
              }}
            />
          ))}
        {flair === "halftone" &&
          Array.from({ length: 24 }, (_, i) => {
            const gx = i % 6;
            const gy = Math.floor(i / 6);
            const r = Math.max(3, 16 - (gx + gy) * 2.2);
            return (
              <div
                key={`h${i}`}
                style={{
                  position: "absolute",
                  display: "flex",
                  width: r * 2,
                  height: r * 2,
                  borderRadius: r * 2,
                  left: 24 + gx * 44,
                  bottom: 20 + gy * 44,
                  background: gx % 2 === gy % 2 ? accentB : accent,
                  opacity: 0.4,
                }}
              />
            );
          })}
        {flair === "rays" && (
          <div
            style={{
              position: "absolute",
              display: "flex",
              right: -220,
              top: -220,
              width: 560,
              height: 560,
              borderRadius: 560,
              backgroundImage: `radial-gradient(circle, ${accent}42 0%, ${accent}00 70%)`,
            }}
          />
        )}
        {flair === "grid" && (
          <div
            style={{
              position: "absolute",
              display: "flex",
              inset: 0,
              backgroundImage: `linear-gradient(${accentB}22 1.5px, transparent 1.5px), linear-gradient(90deg, ${accentB}22 1.5px, transparent 1.5px)`,
              backgroundSize: "44px 44px",
            }}
          />
        )}

        {/* accent frame */}
        <div
          style={{
            position: "absolute",
            top: 22,
            left: 22,
            right: 22,
            bottom: 22,
            border: `3px solid ${accent}`,
            display: "flex",
          }}
        />

        <div
          style={{
            fontFamily: "Orbitron",
            fontSize: 22,
            letterSpacing: 6,
            color: INK,
            display: "flex",
          }}
        >
          offline. — you&apos;re invited
        </div>

        <div
          style={{
            fontFamily: "Title",
            fontSize: title.length > 22 ? 64 : 92,
            color: INK,
            lineHeight: 1.08,
            marginTop: 36,
            maxWidth: 980,
            display: "flex",
            textShadow: effectShadow(spec?.textEffect, accent, accentB),
          }}
        >
          {title.toLowerCase()}
        </div>

        {vibeWords.length > 0 && (
          <div
            style={{
              fontFamily: "Orbitron",
              fontSize: 26,
              color: accentB,
              letterSpacing: 4,
              marginTop: 26,
              display: "flex",
            }}
          >
            {vibeWords.join("  ·  ")}
          </div>
        )}

        <div style={{ display: "flex", marginTop: "auto", alignItems: "flex-end" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div
              style={{
                fontFamily: "Orbitron",
                fontSize: 30,
                color: INK,
                display: "flex",
              }}
            >
              {event ? fmtWhen(event.startsAt) : "text one sentence. get people together."}
            </div>
            <div
              style={{
                fontFamily: "Orbitron",
                fontSize: 26,
                color: accent,
                display: "flex",
              }}
            >
              {event
                ? event.canceledAt
                  ? "called off. rain check."
                  : +event.startsAt < Date.now()
                    ? `that's a wrap ✶ the ${daypart(event.startsAt)} happened`
                    : spotsLeft > 0
                      ? `${String(spotsLeft).padStart(2, "0")}/${event.capacity} spots left · rsvp = one tap`
                      : "spots gone. join the waitlist."
                : "phones down at the door"}
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Title", data: titleFont, weight: 400 as const, style: "normal" as const },
        { name: "Orbitron", data: orbitron, weight: 700 as const, style: "normal" as const },
      ],
    },
  );
}
