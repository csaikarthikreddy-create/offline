"use client";

import type { PosterProps } from "./Poster";
import { shortVenue } from "@/lib/poster-art";
import { POSTER_SIZE as SIZE, fmtDate, fmtTime, usePosterScale } from "./poster-kit";

/** EDITORIAL template — minimal gallery poster: tiny mono details up top,
 *  then the title spaced word-by-word down the page in serif, red + blue,
 *  one small photo inline. "Let's have a good time" energy. */

const FONT = `
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;700&family=IBM+Plex+Mono:wght@400&display=swap');
.ed-serif{ font-family:'Playfair Display', serif; }
.ed-mono{ font-family:'IBM Plex Mono', monospace; }
`;

export default function EditorialPoster(p: PosterProps) {
  const { rootRef, scale } = usePosterScale();
  const red = p.palette?.accent ?? "#C0392B";
  const blue = p.palette?.accentB ?? "#2E5AAC";
  const paper = "#F1EFE9";
  const venue = shortVenue(p.address);
  const words = p.title.trim().split(/\s+/).slice(0, 5);
  const photo = (p.photos ?? [])[0];
  // space the words down the sheet; last word is the big colored payoff
  const top = 250;
  const gap = Math.min(120, (SIZE - top - 90) / Math.max(1, words.length));
  const wordSize = (i: number) => (i === words.length - 1 ? Math.min(140, gap * 1.5) : Math.min(78, gap * 0.72));

  return (
    <div ref={rootRef} role="img" aria-label={`poster for ${p.title}`} className="relative w-full overflow-hidden" style={{ aspectRatio: "1 / 1" }}>
      <style>{FONT}</style>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-full w-full" aria-hidden>
        <rect width={SIZE} height={SIZE} fill={paper} />
      </svg>

      <div className="absolute left-0 top-0 origin-top-left" style={{ width: SIZE, height: SIZE, transform: `scale(${scale})` }}>
        {/* three-column details header */}
        <div className="ed-mono" style={{ position: "absolute", top: 54, left: 54, right: 54, display: "flex", justifyContent: "space-between", fontSize: 15, lineHeight: 1.5, color: "#222", textTransform: "capitalize" }}>
          <span style={{ whiteSpace: "pre-line" }}>{fmtDate(p.startsAt)}{"\n"}{fmtTime(p.startsAt)}</span>
          <span style={{ textAlign: "center" }}>offline</span>
          <span style={{ textAlign: "right", whiteSpace: "pre-line", maxWidth: 180 }}>{venue || "location on rsvp"}</span>
        </div>

        {/* the title, spaced down the page */}
        {words.map((w, i) => {
          const isLast = i === words.length - 1;
          const alignLeft = i % 2 === 0;
          return (
            <div
              key={i}
              className="ed-serif"
              style={{
                position: "absolute",
                top: top + i * gap,
                left: alignLeft ? 60 : undefined,
                right: alignLeft ? undefined : 60,
                fontSize: wordSize(i),
                fontWeight: isLast ? 700 : 500,
                color: isLast ? blue : red,
                textTransform: "uppercase",
                letterSpacing: "0.02em",
                lineHeight: 1,
              }}
            >
              {w}
            </div>
          );
        })}

        {/* one small photo, centered between the words */}
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" style={{ position: "absolute", top: top + gap * 1.4, left: 300, width: 150, height: 100, objectFit: "cover" }} />
        )}
      </div>
    </div>
  );
}
