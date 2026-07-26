"use client";

import type { PosterProps } from "./Poster";
import { shortVenue } from "@/lib/poster-art";
import { POSTER_SIZE as SIZE, fmtDate, fmtTime, usePosterScale } from "./poster-kit";

/** GUEST CHECK template — a diner check pad: script masthead, ruled table
 *  grid, the coupe-girl photo printed on it, red marker scrawled across.
 *  "A little party never killed nobody" energy. Photo = baked static asset,
 *  zero runtime API calls. */

const FONT = `
@import url('https://fonts.googleapis.com/css2?family=Dancing+Script:wght@600&family=Caveat:wght@700&family=IBM+Plex+Mono:wght@400;500&display=swap');
.rc-script{ font-family:'Dancing Script', cursive; }
.rc-marker{ font-family:'Caveat', cursive; }
.rc-mono{ font-family:'IBM Plex Mono', monospace; }
`;

const PAPER = "#F1EEE4";
const GRID = "#7FA8C9";
const INK = "#26303A";

export default function ReceiptPoster(p: PosterProps) {
  const { rootRef, scale } = usePosterScale();
  const red = p.palette?.accent ?? "#D0342C";
  const venue = shortVenue(p.address);
  const photo = (p.photos ?? [])[0];

  return (
    <div ref={rootRef} role="img" aria-label={`poster for ${p.title}`} className="relative w-full overflow-hidden" style={{ aspectRatio: "1 / 1" }}>
      <style>{FONT}</style>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-full w-full" aria-hidden>
        <rect width={SIZE} height={SIZE} fill={PAPER} />
        {Array.from({ length: 11 }, (_, i) => (
          <line key={`h${i}`} x1="52" y1={198 + i * 44} x2={SIZE - 52} y2={198 + i * 44} stroke={GRID} strokeWidth="1.6" opacity="0.7" />
        ))}
        {[150, 320, 480].map((x) => (
          <line key={x} x1={x} y1="198" x2={x} y2={638} stroke={GRID} strokeWidth="1.4" opacity="0.5" />
        ))}
        <line x1="52" y1="160" x2={SIZE - 52} y2="160" stroke={INK} strokeWidth="2.5" />
        <line x1="52" y1="640" x2={SIZE - 52} y2="640" stroke={INK} strokeWidth="2.5" />
      </svg>

      <div className="absolute left-0 top-0 origin-top-left" style={{ width: SIZE, height: SIZE, transform: `scale(${scale})` }}>
        <div className="rc-script" style={{ position: "absolute", top: 34, left: 0, right: 0, textAlign: "center", fontSize: 72, color: INK, lineHeight: 1 }}>
          Guest Check
        </div>
        <div className="rc-mono" style={{ position: "absolute", top: 122, left: 52, right: 52, display: "flex", justifyContent: "space-between", fontSize: 14, letterSpacing: "0.08em", color: INK, textTransform: "uppercase" }}>
          <span>server: offline</span>
          <span>table: {venue ? venue.slice(0, 14) : "tba"}</span>
          <span>guests: {p.capacity}</span>
          <span>№ 79{String(p.capacity).padStart(2, "0")}</span>
        </div>

        {/* the photo — host pic if taped, else the baked coupe-girl cutout
            printed into the paper via multiply */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo ?? "/cutouts/coupe-girl.jpg"}
          alt=""
          style={{
            position: "absolute",
            top: 212,
            left: photo ? 190 : 216,
            width: photo ? 340 : 300,
            height: 396,
            objectFit: "cover",
            mixBlendMode: photo ? undefined : "multiply",
            filter: photo ? "grayscale(1) contrast(1.1)" : "contrast(1.05)",
            ...(photo ? { border: `2px solid ${INK}` } : {}),
          }}
        />

        {/* the red marker scrawl — the title across the whole check */}
        <div className="rc-marker" style={{ position: "absolute", top: 244, left: 40, right: 40, textAlign: "center", fontSize: p.title.length > 18 ? 84 : 106, lineHeight: 0.88, color: red, transform: "rotate(-8deg)" }}>
          {p.title}
        </div>

        <div className="rc-marker" style={{ position: "absolute", top: 552, left: 60, fontSize: 42, color: red, transform: "rotate(-4deg)" }}>
          {fmtDate(p.startsAt)} · {fmtTime(p.startsAt)}
        </div>

        <div style={{ position: "absolute", bottom: 26, left: 52, right: 52, display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <span className="rc-script" style={{ fontSize: 44, color: INK }}>Thank You</span>
          <span className="rc-mono" style={{ fontSize: 14, color: INK, textTransform: "uppercase", letterSpacing: "0.1em" }}>
            tax: none · total: {p.spotsLeft > 0 ? `${p.spotsLeft} spots left` : "sold out"} · rsvp →
          </span>
        </div>
      </div>
    </div>
  );
}
