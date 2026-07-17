import { ImageResponse } from "next/og";
import { readFile } from "fs/promises";
import path from "path";

/** The link preview for the whole site — pasted into imessage / whatsapp /
 *  slack, offline.party unfurls as a branded poster card instead of a gray
 *  box. Same paper/ink/pink language as the app; per-event pages override
 *  this with their own poster. Also serves as the twitter card image. */

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "offline — the invite link that puts phones down";

const PAPER = "#FAF8F2";
const INK = "#211D17";
const PINK = "#FF2D92";
const BUTTER = "#F6E39C";

const font = (file: string) =>
  readFile(path.join(process.cwd(), "src/assets/fonts", file));

export default async function Image() {
  const [dela, orbitron] = await Promise.all([
    font("DelaGothicOne-Regular.ttf"),
    font("Orbitron-Bold.ttf"),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: PAPER,
          backgroundImage: `radial-gradient(circle at 88% 12%, ${PINK}1f 0%, ${PAPER}00 42%), radial-gradient(circle at 6% 96%, ${BUTTER}55 0%, ${PAPER}00 40%)`,
          padding: 64,
          position: "relative",
        }}
      >
        {/* ink frame — the poster border */}
        <div
          style={{
            position: "absolute",
            top: 24,
            left: 24,
            right: 24,
            bottom: 24,
            border: `3px solid ${INK}`,
            display: "flex",
          }}
        />

        {/* wordmark row */}
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              display: "flex",
              fontFamily: "Title",
              fontSize: 34,
              color: INK,
            }}
          >
            offline
          </div>
          <div
            style={{
              display: "flex",
              background: PINK,
              color: PAPER,
              fontFamily: "Orbitron",
              fontSize: 18,
              letterSpacing: 3,
              padding: "6px 12px",
              transform: "rotate(-2deg)",
            }}
          >
            NO FEED
          </div>
        </div>

        {/* the shout */}
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              fontFamily: "Title",
              fontSize: 76,
              lineHeight: 1.02,
              color: INK,
            }}
          >
            text one sentence.
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              fontFamily: "Title",
              fontSize: 76,
              lineHeight: 1.02,
              color: INK,
            }}
          >
            get a&nbsp;
            <span
              style={{
                display: "flex",
                background: PINK,
                color: PAPER,
                padding: "2px 18px",
                transform: "rotate(-2deg)",
              }}
            >
              party
            </span>
            .
          </div>
        </div>

        {/* the loop */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            fontFamily: "Orbitron",
            fontSize: 24,
            letterSpacing: 2,
            color: INK,
          }}
        >
          one shot at the door&nbsp;&nbsp;·&nbsp;&nbsp;
          <span style={{ display: "flex", color: PINK }}>
            it all develops 12 hours later
          </span>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Title", data: dela, weight: 400 as const, style: "normal" as const },
        { name: "Orbitron", data: orbitron, weight: 700 as const, style: "normal" as const },
      ],
    },
  );
}
