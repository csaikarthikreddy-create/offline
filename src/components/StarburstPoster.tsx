"use client";

import type { PosterProps } from "./Poster";
import { shortVenue } from "@/lib/poster-art";
import { POSTER_SIZE as SIZE, fmtTime, usePosterScale } from "./poster-kit";

/** STARBURST template — riso pop-up poster: a big jagged star behind bold
 *  headline + oversized date numbers. "Hey Paris" energy. Code-drawn. */

const FONT = `
@import url('https://fonts.googleapis.com/css2?family=Archivo:wght@700;900&family=IBM+Plex+Mono:wght@400;500&display=swap');
.sb-head{ font-family:'Archivo', sans-serif; font-weight:900; }
.sb-mono{ font-family:'IBM Plex Mono', monospace; }
`;

function starPoints(cx: number, cy: number, spikes: number, outer: number, inner: number) {
  const pts: string[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
  }
  return pts.join(" ");
}

function headSize(title: string) {
  const n = title.length;
  if (n > 22) return 62;
  if (n > 14) return 82;
  return 104;
}

export default function StarburstPoster(p: PosterProps) {
  const { rootRef, scale } = usePosterScale();
  const accent = p.palette?.accent ?? "#C1352A"; // red type
  const accentB = p.palette?.accentB ?? "#E5654B"; // coral star
  const paper = "#F0EBDF";
  const venue = shortVenue(p.address);
  const dd = String(p.startsAt.getDate()).padStart(2, "0");
  const mon = p.startsAt.toLocaleDateString("en-US", { month: "short" }).toUpperCase();

  return (
    <div ref={rootRef} role="img" aria-label={`poster for ${p.title}`} className="relative w-full overflow-hidden" style={{ aspectRatio: "1 / 1" }}>
      <style>{FONT}</style>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <filter id="sbGrain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" /><feColorMatrix type="saturate" values="0" /></filter>
        </defs>
        <rect width={SIZE} height={SIZE} fill={paper} />
        <polygon points={starPoints(470, 380, 12, 340, 150)} fill={accentB}>
          <animateTransform attributeName="transform" type="rotate" dur="90s" repeatCount="indefinite" from="0 470 380" to="360 470 380" />
        </polygon>
        <polygon points={starPoints(470, 380, 12, 250, 108)} fill={paper} opacity="0.35" />
        <rect width={SIZE} height={SIZE} filter="url(#sbGrain)" opacity="0.06" style={{ mixBlendMode: "multiply" }} />
      </svg>

      <div className="absolute left-0 top-0 origin-top-left" style={{ width: SIZE, height: SIZE, transform: `scale(${scale})`, color: accent }}>
        {/* headline top-left */}
        <div className="sb-head" style={{ position: "absolute", left: 52, top: 56, fontSize: headSize(p.title), lineHeight: 0.92, letterSpacing: "-0.01em", textTransform: "uppercase", maxWidth: 420 }}>
          {p.title}!
        </div>
        {/* blurb */}
        {p.finePrint && (
          <div className="sb-mono" style={{ position: "absolute", left: 54, top: 220, width: 300, fontSize: 17, lineHeight: 1.5, textTransform: "uppercase", letterSpacing: "0.04em" }}>
            {p.finePrint}
          </div>
        )}
        {/* circled stamp — venue */}
        {venue && (
          <div className="sb-head" style={{ position: "absolute", right: 60, top: 300, width: 150, height: 150, border: `3px solid ${accent}`, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", fontSize: 20, textTransform: "uppercase", transform: "rotate(-8deg)", padding: 14, lineHeight: 1 }}>
            {venue}
          </div>
        )}
        {/* big date bottom-left */}
        <div style={{ position: "absolute", left: 52, bottom: 56 }}>
          <div className="sb-mono" style={{ fontSize: 18, letterSpacing: "0.12em", textTransform: "uppercase" }}>date · {mon}</div>
          <div className="sb-head" style={{ fontSize: 150, lineHeight: 0.82 }}>{dd}</div>
        </div>
        {/* time + cta bottom-right */}
        <div className="sb-head" style={{ position: "absolute", right: 52, bottom: 56, textAlign: "right", fontSize: 40, lineHeight: 1, textTransform: "uppercase" }}>
          {fmtTime(p.startsAt)}
          <div className="sb-mono" style={{ fontSize: 20, marginTop: 10, letterSpacing: "0.06em" }}>tap to rsvp →</div>
        </div>
      </div>
    </div>
  );
}
