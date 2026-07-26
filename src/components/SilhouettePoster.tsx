"use client";

import type { PosterProps } from "./Poster";
import { shortVenue } from "@/lib/poster-art";
import { POSTER_SIZE as SIZE, fmtDate, fmtTime, usePosterScale } from "./poster-kit";

/** SILHOUETTE template — a street flyposter: photo backdrop, white paper
 *  cut-out figures with handwritten scrawl, bold headline, info bar.
 *  "Others / Sunday" energy. Uses the host photo/ai bg when there is one. */

const FONT = `
@import url('https://fonts.googleapis.com/css2?family=Caveat:wght@700&family=Archivo:wght@800;900&display=swap');
.sl-hand{ font-family:'Caveat', cursive; }
.sl-head{ font-family:'Archivo', sans-serif; font-weight:900; }
`;

/** a solid paper cut-out figure — head + a tapered torso, no leg split so
 *  the handwritten scrawl sits cleanly on the body */
function Figure({ x, w, h }: { x: number; w: number; h: number }) {
  const cx = x + w / 2;
  const headR = w * 0.2;
  const neckY = -h + headR * 2.1;
  return (
    <g fill="#f4f1ea" stroke="#111" strokeWidth="2" strokeOpacity="0.12">
      <circle cx={cx} cy={-h + headR} r={headR} />
      <path
        d={`M ${cx - w * 0.16} ${neckY}
            Q ${x + w * 0.02} ${neckY + h * 0.12} ${x} ${-h * 0.02}
            L ${x + w} ${-h * 0.02}
            Q ${x + w * 0.98} ${neckY + h * 0.12} ${cx + w * 0.16} ${neckY}
            Z`}
      />
    </g>
  );
}

export default function SilhouettePoster(p: PosterProps) {
  const { rootRef, scale } = usePosterScale();
  const accent = p.palette?.accent ?? "#2E6BE6";
  const accentB = p.palette?.accentB ?? "#1a1a1a";
  const bg = p.bgImage ?? (p.photos ?? [])[0];
  const venue = shortVenue(p.address);

  return (
    <div ref={rootRef} role="img" aria-label={`poster for ${p.title}`} className="relative w-full overflow-hidden" style={{ aspectRatio: "1 / 1" }}>
      <style>{FONT}</style>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <linearGradient id="slBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={accent} /><stop offset="100%" stopColor={accentB} /></linearGradient>
          <filter id="slGrain"><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" stitchTiles="stitch" /><feColorMatrix type="saturate" values="0" /></filter>
        </defs>
        {bg ? (
          <>
            <clipPath id="slFull"><rect width={SIZE} height={SIZE} /></clipPath>
            <image href={bg} width={SIZE} height={SIZE} preserveAspectRatio="xMidYMid slice" clipPath="url(#slFull)" />
            <rect width={SIZE} height={SIZE} fill="#000" opacity="0.18" />
          </>
        ) : (
          <rect width={SIZE} height={SIZE} fill="url(#slBg)" />
        )}
        {/* the paper cut-out figures */}
        <g transform="translate(0 560)">
          <Figure x={110} w={220} h={470} />
          <Figure x={370} w={190} h={410} />
        </g>
        <rect width={SIZE} height={SIZE} filter="url(#slGrain)" opacity="0.08" style={{ mixBlendMode: "overlay" }} />
      </svg>

      <div className="absolute left-0 top-0 origin-top-left" style={{ width: SIZE, height: SIZE, transform: `scale(${scale})` }}>
        {/* headline top */}
        <div className="sl-head" style={{ position: "absolute", left: 44, top: 46, right: 44, fontSize: p.title.length > 14 ? 78 : 104, lineHeight: 0.88, color: accent, textTransform: "uppercase", WebkitTextStroke: "2px #fff", letterSpacing: "-0.01em" }}>
          {p.title}
        </div>
        {/* handwritten scrawl on the figures */}
        <div className="sl-hand" style={{ position: "absolute", left: 150, top: 250, width: 150, fontSize: 46, lineHeight: 0.95, color: "#1a1a1a", transform: "rotate(-4deg)" }}>
          {p.finePrint ?? "you're invited x"}
        </div>
        <div className="sl-hand" style={{ position: "absolute", left: 400, top: 320, width: 150, fontSize: 40, lineHeight: 0.95, color: "#1a1a1a", transform: "rotate(3deg)" }}>
          {fmtTime(p.startsAt)} pull up
        </div>
        {/* info bar bottom */}
        <div className="sl-head" style={{ position: "absolute", left: 40, right: 40, bottom: 40, background: accent, color: "#fff", padding: "16px 22px", borderRadius: 10, display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: 30, textTransform: "uppercase" }}>
          <span>{fmtTime(p.startsAt)} · {(venue || "rsvp for addy").slice(0, 22)}</span>
          <span className="sl-hand" style={{ fontSize: 34 }}>{fmtDate(p.startsAt)}</span>
        </div>
      </div>
    </div>
  );
}
