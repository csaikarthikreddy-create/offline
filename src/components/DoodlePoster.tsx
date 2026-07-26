"use client";

import type { PosterProps } from "./Poster";
import { shortVenue } from "@/lib/poster-art";
import { POSTER_SIZE as SIZE, fmtTime, usePosterScale } from "./poster-kit";

/** DOODLE template — hand-drawn party crowd line-art, brush headline, red
 *  date. "Classico Night" flyer energy. Code-drawn. */

const FONT = `
@import url('https://fonts.googleapis.com/css2?family=Caveat:wght@700&family=Anton&family=IBM+Plex+Mono:wght@400;500&display=swap');
.dd-brush{ font-family:'Anton', sans-serif; }
.dd-mono{ font-family:'IBM Plex Mono', monospace; }
`;

const INK = "#1c1c18";

/** a single partygoer — round head, curved body, one arm up with a glass */
function Reveler({ x, s, up, ink }: { x: number; s: number; up: boolean; ink: string }) {
  return (
    <g transform={`translate(${x} 0) scale(${s})`} fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="0" cy="-40" r="15" />
      <path d="M -14 30 Q 0 -22 14 30" />
      {up ? <path d="M 6 -14 L 26 -40" /> : <path d="M 8 -12 L 24 -2" />}
      <path d="M -6 -14 L -22 4" />
      {up && <><circle cx="30" cy="-46" r="7" /><path d="M 25 -46 h 10" /></>}
    </g>
  );
}

function DiscoBall({ x, y, ink }: { x: number; y: number; ink: string }) {
  return (
    <g transform={`translate(${x} ${y})`} fill="none" stroke={ink} strokeWidth="3.5">
      <line x1="0" y1="-46" x2="0" y2="-30" />
      <circle cx="0" cy="0" r="30" />
      <path d="M -30 -10 H 30 M -30 10 H 30 M -21 -26 Q 0 -18 21 -26 M -21 26 Q 0 18 21 26" strokeWidth="2" />
      <path d="M -10 -28 V 28 M 10 -28 V 28" strokeWidth="2" />
    </g>
  );
}

function headSize(title: string) {
  const n = title.length;
  if (n > 18) return 96;
  if (n > 11) return 116;
  return 140;
}

export default function DoodlePoster(p: PosterProps) {
  const { rootRef, scale } = usePosterScale();
  const accent = p.palette?.accent ?? "#C1352A";
  const paper = "#F2EDDF";
  const venue = shortVenue(p.address);
  const dow = p.startsAt.toLocaleDateString("en-US", { weekday: "long" }).toUpperCase();
  const dd = p.startsAt.getDate();

  return (
    <div ref={rootRef} role="img" aria-label={`poster for ${p.title}`} className="relative w-full overflow-hidden" style={{ aspectRatio: "1 / 1" }}>
      <style>{FONT}</style>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-full w-full" aria-hidden>
        <defs><filter id="ddGrain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" /><feColorMatrix type="saturate" values="0" /></filter></defs>
        <rect width={SIZE} height={SIZE} fill={paper} />
        {/* the crowd — a rowdy line-art band, dropped clear of the info line */}
        <g transform="translate(0 470)">
          <DiscoBall x={200} y={-58} ink={INK} />
          <DiscoBall x={470} y={-78} ink={INK} />
          <Reveler x={110} s={1.5} up ink={INK} />
          <Reveler x={210} s={1.7} up={false} ink={INK} />
          <Reveler x={300} s={1.9} up ink={INK} />
          <Reveler x={400} s={1.7} up={false} ink={INK} />
          <Reveler x={490} s={1.9} up ink={INK} />
          <Reveler x={580} s={1.6} up={false} ink={INK} />
          <Reveler x={640} s={1.5} up ink={INK} />
        </g>
        <rect width={SIZE} height={SIZE} filter="url(#ddGrain)" opacity="0.06" style={{ mixBlendMode: "multiply" }} />
      </svg>

      <div className="absolute left-0 top-0 origin-top-left" style={{ width: SIZE, height: SIZE, transform: `scale(${scale})` }}>
        {/* brush headline top */}
        <div className="dd-brush" style={{ position: "absolute", left: 46, top: 44, right: 46, fontSize: headSize(p.title), lineHeight: 0.86, color: accent, textTransform: "uppercase", transform: "rotate(-2deg)" }}>
          {p.title}
        </div>
        {/* one clean line under the headline, clear of the crowd's heads */}
        <div className="dd-mono" style={{ position: "absolute", left: 48, top: 268, right: 48, fontSize: 18, color: INK, textTransform: "uppercase", fontWeight: 500, letterSpacing: "0.04em", display: "flex", justifyContent: "space-between" }}>
          <span>{p.byob ? "byob · no cover" : "free entry"}</span>
          <span>{(venue || "the usual spot").toUpperCase().slice(0, 22)}</span>
        </div>
        {/* date + rsvp bottom */}
        <div className="dd-brush" style={{ position: "absolute", left: 46, bottom: 90, fontSize: 64, color: accent, textTransform: "uppercase", lineHeight: 0.9 }}>
          {dow} {dd}
        </div>
        <div className="dd-mono" style={{ position: "absolute", left: 48, bottom: 48, fontSize: 18, color: INK, letterSpacing: "0.04em" }}>
          {fmtTime(p.startsAt)} · tap in chat to rsvp →
        </div>
      </div>
    </div>
  );
}
