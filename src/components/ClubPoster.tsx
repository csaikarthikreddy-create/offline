"use client";

import type { PosterProps } from "./Poster";
import { shortVenue } from "@/lib/poster-art";
import { POSTER_SIZE as SIZE, fmtTime, usePosterScale } from "./poster-kit";

/** COUNTRY CLUB template — "Serve & Sip": cream card, double wavy green/pink
 *  border, italic serif script title, crossed rackets, small-caps details.
 *  Preppy garden-party energy. Fully code-drawn. */

const FONT = `
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@1,600;1,700&family=Cormorant+Garamond:wght@500;600&family=IBM+Plex+Mono:wght@400;500&display=swap');
.cc-script{ font-family:'Playfair Display', serif; font-style:italic; }
.cc-serif{ font-family:'Cormorant Garamond', serif; }
.cc-mono{ font-family:'IBM Plex Mono', monospace; }
`;

const CREAM = "#F4F1E6";
const GREEN = "#5B7B4C";
const PINK = "#E9C9CF";

/** a wavy rounded-rect ring drawn as a squiggle path */
function WavyRing({ inset, color, w }: { inset: number; color: string; w: number }) {
  const a = 7; // wave amplitude
  const step = 36;
  const L = inset, R = SIZE - inset, T = inset, B = SIZE - inset;
  let d = `M ${L} ${T}`;
  for (let x = L; x < R; x += step) d += ` Q ${x + step / 2} ${T + ((x / step) % 2 ? a : -a)} ${Math.min(x + step, R)} ${T}`;
  for (let y = T; y < B; y += step) d += ` Q ${R + ((y / step) % 2 ? a : -a)} ${y + step / 2} ${R} ${Math.min(y + step, B)}`;
  for (let x = R; x > L; x -= step) d += ` Q ${x - step / 2} ${B + ((x / step) % 2 ? a : -a)} ${Math.max(x - step, L)} ${B}`;
  for (let y = B; y > T; y -= step) d += ` Q ${L + ((y / step) % 2 ? a : -a)} ${y - step / 2} ${L} ${Math.max(y - step, T)}`;
  return <path d={d + " Z"} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" />;
}

function Racket({ x, y, rot }: { x: number; y: number; rot: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`} stroke={GREEN} fill="none" strokeWidth="4" strokeLinecap="round">
      <ellipse cx="0" cy="-26" rx="24" ry="32" fill={PINK} fillOpacity="0.4" />
      <path d="M -14 -44 V -8 M 0 -50 V -2 M 14 -44 V -8 M -20 -34 H 20 M -23 -20 H 23" strokeWidth="1.6" />
      <line x1="0" y1="6" x2="0" y2="44" strokeWidth="6" />
    </g>
  );
}

export default function ClubPoster(p: PosterProps) {
  const { rootRef, scale } = usePosterScale();
  const venue = shortVenue(p.address) || "the country club";
  const dow = p.startsAt.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase();
  const day = p.startsAt.getDate();
  const mon = p.startsAt.toLocaleDateString("en-US", { month: "long" }).toUpperCase();
  const words = p.title.trim().split(/\s+/);
  const amp = words.length > 1;

  return (
    <div ref={rootRef} role="img" aria-label={`poster for ${p.title}`} className="relative w-full overflow-hidden" style={{ aspectRatio: "1 / 1" }}>
      <style>{FONT}</style>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-full w-full" aria-hidden>
        <rect width={SIZE} height={SIZE} fill={CREAM} />
        {/* candy-stripe margin, then the double wavy rings */}
        {Array.from({ length: 20 }, (_, i) => (
          <rect key={i} x={-40 + i * 44} y={0} width={16} height={SIZE} fill={i % 2 ? GREEN : PINK} opacity="0.12" transform={`rotate(0)`} />
        ))}
        <rect x="26" y="26" width={SIZE - 52} height={SIZE - 52} fill={CREAM} />
        <WavyRing inset={34} color={GREEN} w={3.5} />
        <WavyRing inset={48} color={PINK} w={2.5} />
        <Racket x={302} y={132} rot={-24} />
        <Racket x={418} y={132} rot={24} />
        {/* a tiny tennis ball between them */}
        <circle cx="360" cy="150" r="11" fill="#DCE64F" stroke={GREEN} strokeWidth="2" />
        <path d="M 352 142 q 8 8 0 16 M 368 142 q -8 8 0 16" fill="none" stroke={GREEN} strokeWidth="1.5" />
      </svg>

      <div className="absolute left-0 top-0 origin-top-left" style={{ width: SIZE, height: SIZE, transform: `scale(${scale})` }}>
        {/* the script title — "Serve & Sip" treatment */}
        <div className="cc-script" style={{ position: "absolute", top: 196, left: 70, right: 70, textAlign: "center", fontSize: p.title.length > 16 ? 74 : 96, lineHeight: 0.96, color: GREEN, fontWeight: 700 }}>
          {amp ? (
            <>
              {words.slice(0, Math.ceil(words.length / 2)).join(" ")}
              <span style={{ fontSize: "0.7em", padding: "0 10px", color: "#C48A94" }}>&amp;</span>
              {words.slice(Math.ceil(words.length / 2)).join(" ")}
            </>
          ) : (
            p.title
          )}
        </div>

        <div className="cc-mono" style={{ position: "absolute", top: 356, left: 0, right: 0, textAlign: "center", fontSize: 15, letterSpacing: "0.28em", color: GREEN, textTransform: "uppercase" }}>
          you are cordially invited
        </div>

        {/* date row — DOW | DD | MONTH with rules, like the ref */}
        <div className="cc-serif" style={{ position: "absolute", top: 400, left: 140, right: 140, display: "flex", alignItems: "center", justifyContent: "center", gap: 22, color: GREEN, fontSize: 30, letterSpacing: "0.12em", textTransform: "uppercase" }}>
          <span>{dow}</span>
          <span style={{ borderLeft: `1.5px solid ${GREEN}`, borderRight: `1.5px solid ${GREEN}`, padding: "2px 22px", fontSize: 46, fontWeight: 600 }}>{day}</span>
          <span>{mon}</span>
        </div>

        <div className="cc-serif" style={{ position: "absolute", top: 486, left: 0, right: 0, textAlign: "center", fontSize: 26, letterSpacing: "0.14em", color: GREEN, textTransform: "uppercase" }}>
          {fmtTime(p.startsAt)} · {venue}
        </div>

        <div className="cc-mono" style={{ position: "absolute", bottom: 76, left: 0, right: 0, textAlign: "center", fontSize: 14, letterSpacing: "0.24em", color: "#C48A94", textTransform: "uppercase" }}>
          dress code: {p.finePrint ? p.finePrint.slice(0, 26) : "club casual"}
        </div>
        <div className="cc-mono" style={{ position: "absolute", bottom: 52, left: 0, right: 0, textAlign: "center", fontSize: 13, letterSpacing: "0.2em", color: GREEN, textTransform: "uppercase" }}>
          {p.spotsLeft > 0 ? `${p.spotsLeft} places remain · rsvp →` : "at capacity · waitlist open"}
        </div>
      </div>
    </div>
  );
}
