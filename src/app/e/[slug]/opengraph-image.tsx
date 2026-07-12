import { ImageResponse } from "next/og";
import { readFile } from "fs/promises";
import path from "path";
import { getEventBySlug } from "@/lib/services";
import { paletteFor, parseDesignSpec } from "@/lib/design-spec";
import { packFor } from "@/lib/stylepacks";

/** The link preview IS the poster — rendered server-side to a real PNG
 *  (Satori via next/og). Same design tokens as the live SVG poster:
 *  paper + ink + the design-spec's two accent inks, real crisp type,
 *  nothing diffusion-hallucinated. */

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "the invite";

const PAPER = "#FAFAFA";
const INK = "#0A0A0A";
const FLASH = "#FF2D92";

const font = (file: string) =>
  readFile(path.join(process.cwd(), "src/assets/fonts", file));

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
  const [event, dela, orbitron] = await Promise.all([
    getEventBySlug(slug),
    font("DelaGothicOne-Regular.ttf"),
    font("Orbitron-Bold.ttf"),
  ]);

  const spec = event ? parseDesignSpec(event.designSpec) : null;
  const pack = event ? packFor(event.stylePack) : null;
  const accent = paletteFor(spec)?.accent ?? pack?.inkA ?? FLASH;
  const accentB = paletteFor(spec)?.accentB ?? pack?.inkB ?? INK;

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
          background: PAPER,
          padding: 48,
          position: "relative",
        }}
      >
        {/* accent frame */}
        <div
          style={{
            position: "absolute",
            top: 20,
            left: 20,
            right: 20,
            bottom: 20,
            border: `3px solid ${accent}`,
            display: "flex",
          }}
        />
        {/* accent corner blocks */}
        <div
          style={{
            position: "absolute",
            right: 20,
            top: 20,
            width: 130,
            height: 130,
            background: accent,
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            right: 20,
            top: 160,
            width: 130,
            height: 44,
            background: accentB,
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
            fontFamily: "Dela",
            fontSize: title.length > 22 ? 68 : 96,
            color: INK,
            lineHeight: 1.05,
            marginTop: 40,
            maxWidth: 960,
            display: "flex",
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
              {event ? fmtWhen(event.startsAt) : "text one sentence. get a party."}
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
                ? spotsLeft > 0
                  ? `${String(spotsLeft).padStart(2, "0")}/${event.capacity} spots left · rsvp = one tap`
                  : "spots gone. manifest harder."
                : "phones down at the door"}
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Dela", data: dela, weight: 400 as const, style: "normal" as const },
        { name: "Orbitron", data: orbitron, weight: 700 as const, style: "normal" as const },
      ],
    },
  );
}
