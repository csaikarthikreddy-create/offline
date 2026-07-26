"use client";

import type { PosterProps } from "./Poster";
import { shortVenue } from "@/lib/poster-art";
import { POSTER_SIZE as SIZE, fmtDate, fmtTime, usePosterScale } from "./poster-kit";

/** Five more code-drawn looks pulled from the refs: varsity · groovy ·
 *  magazine · coquette · painted cocktails. Photo-aware where the layout
 *  wants a face; otherwise the drawn/baked art carries it. Zero API calls. */

const FONT = `
@import url('https://fonts.googleapis.com/css2?family=Graduate&family=Bagel+Fat+One&family=Playfair+Display:ital,wght@0,700;0,900;1,600&family=Cormorant+Garamond:wght@500;600;700&family=Dancing+Script:wght@600;700&family=Caveat:wght@700&family=IBM+Plex+Mono:wght@400;500&display=swap');
.ft-varsity{ font-family:'Graduate', serif; }
.ft-groovy{ font-family:'Bagel Fat One', system-ui; }
.ft-serif{ font-family:'Playfair Display', serif; }
.ft-corm{ font-family:'Cormorant Garamond', serif; }
.ft-script{ font-family:'Dancing Script', cursive; }
.ft-cav{ font-family:'Caveat', cursive; }
.ft-mono{ font-family:'IBM Plex Mono', monospace; }
`;
const wrap = "relative w-full overflow-hidden";

function Sparkle({ x, y, s, c }: { x: number; y: number; s: number; c: string }) {
  return <path d={`M ${x} ${y - s} L ${x + s * 0.25} ${y - s * 0.25} L ${x + s} ${y} L ${x + s * 0.25} ${y + s * 0.25} L ${x} ${y + s} L ${x - s * 0.25} ${y + s * 0.25} L ${x - s} ${y} L ${x - s * 0.25} ${y - s * 0.25} Z`} fill={c} />;
}

/* ── VARSITY — dark green, pink collegiate, disco + cake ── */
export function VarsityPoster(p: PosterProps) {
  const { rootRef, scale } = usePosterScale();
  const GREEN = p.palette?.accent ?? "#20402F";
  const PINK = p.palette?.accentB ?? "#FF6DAE";
  const CREAM = "#F1EAD8";
  const venue = shortVenue(p.address);
  const dd = p.startsAt.getDate();
  const dow = p.startsAt.toLocaleDateString("en-US", { weekday: "long" }).toUpperCase();
  return (
    <div ref={rootRef} role="img" aria-label={`poster for ${p.title}`} className={wrap} style={{ aspectRatio: "1 / 1", background: GREEN }}>
      <style>{FONT}</style>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-full w-full" aria-hidden>
        {/* burst star behind the number */}
        <Sparkle x={120} y={120} s={40} c={CREAM} />
        <Sparkle x={620} y={430} s={30} c={PINK} />
        {/* disco ball top-right */}
        <g stroke={CREAM} strokeWidth="2.5" fill="none">
          <line x1="600" y1="120" x2="600" y2="150" />
          <circle cx="600" cy="184" r="34" fill={PINK} fillOpacity="0.25" />
          <path d="M566 184h68 M600 150v68 M576 162q24 12 48 0 M576 206q24 -12 48 0" strokeWidth="1.6" />
        </g>
        {/* little cake bottom-left */}
        <g stroke={CREAM} strokeWidth="3" fill="none" transform="translate(96 560)">
          <path d="M-40 40h80v-40q0 -14 -40 -14t-40 14z" />
          <path d="M-40 8q20 12 40 0t40 0" strokeWidth="2" />
          <path d="M0 -54v40 M-4 -54q4 -8 8 0" />
        </g>
      </svg>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: SIZE, height: SIZE, transform: `scale(${scale})` }}>
        {/* title top, pink */}
        <div className="ft-varsity" style={{ position: "absolute", top: 84, left: 40, right: 40, textAlign: "center", fontSize: p.title.length > 14 ? 54 : 72, color: PINK, textTransform: "uppercase", lineHeight: 1, textShadow: `3px 3px 0 ${CREAM}` }}>
          {p.title}
        </div>
        {/* the huge collegiate date number */}
        <div className="ft-varsity" style={{ position: "absolute", top: 220, left: 0, right: 0, textAlign: "center", fontSize: 300, color: PINK, lineHeight: 0.8, textShadow: `6px 6px 0 ${CREAM}` }}>
          {dd}
        </div>
        <div className="ft-varsity" style={{ position: "absolute", top: 232, left: 0, right: 0, textAlign: "center", fontSize: 34, color: CREAM, textTransform: "uppercase", letterSpacing: "0.1em" }}>
          {dow}
        </div>
        <div className="ft-mono" style={{ position: "absolute", bottom: 96, left: 0, right: 0, textAlign: "center", fontSize: 18, color: CREAM, textTransform: "uppercase", letterSpacing: "0.14em" }}>
          {fmtTime(p.startsAt)} · {(venue || "on rsvp").slice(0, 22)}
        </div>
        <div className="ft-varsity" style={{ position: "absolute", bottom: 48, left: 0, right: 0, textAlign: "center", fontSize: 24, color: PINK, textTransform: "uppercase" }}>
          {p.finePrint ? p.finePrint.slice(0, 24) : "pajamas & prosecco"}
        </div>
      </div>
    </div>
  );
}

/* ── GROOVY — 70s rainbow, bubble script, checkerboard ── */
export function GroovyPoster(p: PosterProps) {
  const { rootRef, scale } = usePosterScale();
  const venue = shortVenue(p.address);
  const cols = ["#E8622A", "#E8A32A", "#4FA98A", "#6C4CA6"];
  return (
    <div ref={rootRef} role="img" aria-label={`poster for ${p.title}`} className={wrap} style={{ aspectRatio: "1 / 1" }}>
      <style>{FONT}</style>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <linearGradient id="grv" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F3E7CE" /><stop offset="100%" stopColor="#EAD3B0" />
          </linearGradient>
        </defs>
        <rect width={SIZE} height={SIZE} fill="url(#grv)" />
        {/* concentric rainbow arcs bottom */}
        {cols.map((c, i) => (
          <circle key={i} cx="360" cy="720" r={360 - i * 46} fill="none" stroke={c} strokeWidth="30" opacity="0.85" />
        ))}
        {/* checker top strip */}
        {Array.from({ length: 24 }, (_, c) => [0, 1].map((r) => ((c + r) % 2 === 0 ? <rect key={`${c}${r}`} x={c * 30} y={r * 30} width="30" height="30" fill="#6C4CA6" opacity="0.5" /> : null)))}
        {/* disco ball */}
        <g stroke="#6C4CA6" strokeWidth="2.5" fill="#C9C4D6" transform="translate(560 120)">
          <circle r="40" /><path d="M-40 0h80 M0 -40v80 M-30 -22q30 14 60 0 M-30 22q30 -14 60 0" fill="none" strokeWidth="1.6" />
        </g>
      </svg>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: SIZE, height: SIZE, transform: `scale(${scale})` }}>
        <div className="ft-mono" style={{ position: "absolute", top: 96, left: 0, right: 0, textAlign: "center", fontSize: 18, letterSpacing: "0.2em", color: "#6C4CA6", textTransform: "uppercase" }}>
          join us for a groovy
        </div>
        <div className="ft-groovy" style={{ position: "absolute", top: 132, left: 30, right: 30, textAlign: "center", fontSize: p.title.length > 12 ? 90 : 116, lineHeight: 0.92, color: "#E8622A", textShadow: "3px 3px 0 #6C4CA6", textTransform: "lowercase" }}>
          {p.title}
        </div>
        <div className="ft-groovy" style={{ position: "absolute", top: 360, left: 0, right: 0, textAlign: "center", fontSize: 40, color: "#4FA98A", textShadow: "2px 2px 0 #E8A32A" }}>
          {fmtDate(p.startsAt)}
        </div>
        <div className="ft-mono" style={{ position: "absolute", bottom: 70, left: 0, right: 0, textAlign: "center", fontSize: 16, color: "#F3E7CE", textTransform: "uppercase", letterSpacing: "0.1em", lineHeight: 1.8 }}>
          {fmtTime(p.startsAt)} · {(venue || "far out").slice(0, 22)}<br />
          {p.finePrint ? p.finePrint.slice(0, 30) : "bust out your bell-bottoms"} · rsvp →
        </div>
      </div>
    </div>
  );
}

/* ── MAGAZINE — maroon vintage collage, lips + coupe + newsprint scraps ── */
export function MagazinePoster(p: PosterProps) {
  const { rootRef, scale } = usePosterScale();
  const MAROON = p.palette?.accent ?? "#5A1E20";
  const venue = shortVenue(p.address);
  const photo = (p.photos ?? [])[0];
  return (
    <div ref={rootRef} role="img" aria-label={`poster for ${p.title}`} className={wrap} style={{ aspectRatio: "1 / 1", background: MAROON }}>
      <style>{FONT}</style>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: SIZE, height: SIZE, transform: `scale(${scale})` }}>
        {/* newsprint scraps torn in corners */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/cutouts/newsprint.jpg" alt="" style={{ position: "absolute", top: -20, left: -20, width: 300, height: 260, objectFit: "cover", transform: "rotate(-6deg)", opacity: 0.9 }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/cutouts/newsprint.jpg" alt="" style={{ position: "absolute", bottom: -30, right: -20, width: 320, height: 240, objectFit: "cover", transform: "rotate(8deg)", opacity: 0.85 }} />
        {/* the center photo plate — host pic or coupe girl */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo ?? "/cutouts/coupe-girl.jpg"} alt="" style={{ position: "absolute", top: 210, left: 235, width: 250, height: 320, objectFit: "cover", border: "6px solid #EFE7D6", boxShadow: "6px 8px 24px rgba(0,0,0,0.5)", filter: photo ? "grayscale(1) contrast(1.05)" : "contrast(1.05)" }} />
        {/* lips cutout */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/cutouts/lips.jpg" alt="" style={{ position: "absolute", top: 120, right: 60, width: 150, transform: "rotate(-10deg)", mixBlendMode: "multiply" }} />
        {/* VOGUE-style masthead */}
        <div className="ft-serif" style={{ position: "absolute", top: 40, left: 40, fontSize: 78, fontWeight: 900, color: "#EFE7D6", letterSpacing: "0.04em", lineHeight: 0.9, textShadow: "2px 2px 0 rgba(0,0,0,0.3)" }}>
          {p.title.split(/\s+/)[0]}
        </div>
        {/* title lower */}
        <div className="ft-serif" style={{ position: "absolute", bottom: 150, left: 44, right: 44, fontSize: p.title.length > 16 ? 44 : 60, fontStyle: "italic", fontWeight: 700, color: "#EFE7D6" }}>
          {p.title}
        </div>
        <div className="ft-mono" style={{ position: "absolute", bottom: 96, left: 46, fontSize: 15, color: "#EFE7D6", letterSpacing: "0.14em", textTransform: "uppercase", lineHeight: 1.8 }}>
          {fmtDate(p.startsAt)} · {fmtTime(p.startsAt)}<br />{(venue || "location on rsvp").slice(0, 30)} · rsvp →
        </div>
      </div>
    </div>
  );
}

/* ── COQUETTE — grey minimal, black bow, gold disco, martini, pearls ── */
export function CoquettePoster(p: PosterProps) {
  const { rootRef, scale } = usePosterScale();
  const INK = p.palette?.accent ?? "#3a3a38";
  const GREY = "#E7E5E0";
  const venue = shortVenue(p.address);
  const photo = (p.photos ?? [])[0];
  return (
    <div ref={rootRef} role="img" aria-label={`poster for ${p.title}`} className={wrap} style={{ aspectRatio: "1 / 1", background: GREY }}>
      <style>{FONT}</style>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: SIZE, height: SIZE, transform: `scale(${scale})` }}>
        {/* luxe objects scattered with lots of air */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/cutouts/bow-black.jpg" alt="" style={{ position: "absolute", top: 26, left: 40, width: 130, transform: "rotate(-8deg)", mixBlendMode: "multiply" }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/cutouts/discoball-gold.jpg" alt="" style={{ position: "absolute", bottom: 120, left: 70, width: 130, height: 130, objectFit: "cover", mixBlendMode: "multiply" }} />
        <svg viewBox="0 0 720 720" className="absolute inset-0 h-full w-full" aria-hidden>
          {/* drawn martini bottom-right with a bow */}
          <g transform="translate(500 470)" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round">
            <path d="M-70 0H70L0 82Z" /><path d="M0 82v96 M-40 182H40" />
            <circle cx="-18" cy="30" r="9" fill="#7CB518" /><circle cx="6" cy="24" r="9" fill="#7CB518" />
            <path d="M-30 44l60 -46" />
            <path d="M62 -10c18 -16 30 -6 22 8c-12 -6 -22 -2 -22 -8 c-18 -16 -30 -6 -22 8c12 -6 22 -2 22 -8" stroke="#C9A24B" />
          </g>
          {/* gold star + pearls */}
          <Sparkle x={560} y={110} s={26} c="#C9A24B" />
          {[[210, 590], [240, 610], [270, 596], [300, 614]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="7" fill="#EFE9DD" stroke={INK} strokeWidth="1" />)}
        </svg>
        {/* optional host photo — a small taped square, coquette-clean */}
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" style={{ position: "absolute", top: 250, right: 60, width: 170, height: 200, objectFit: "cover", border: "5px solid #fff", transform: "rotate(4deg)", boxShadow: "3px 5px 14px rgba(0,0,0,0.2)" }} />
        )}
        <div className="ft-corm" style={{ position: "absolute", top: 240, left: 60, right: photo ? 260 : 60, fontSize: p.title.length > 16 ? 58 : 76, fontWeight: 600, color: INK, lineHeight: 1.02, letterSpacing: "0.01em" }}>
          {p.title}
        </div>
        <div className="ft-script" style={{ position: "absolute", top: p.title.length > 16 ? 400 : 380, left: 62, fontSize: 44, color: "#B98F5A" }}>
          you&apos;re invited ♥
        </div>
        <div className="ft-mono" style={{ position: "absolute", bottom: 54, left: 62, fontSize: 15, color: INK, letterSpacing: "0.14em", textTransform: "uppercase", lineHeight: 1.9 }}>
          {fmtDate(p.startsAt)} · {fmtTime(p.startsAt)}<br />{(venue || "address on rsvp").slice(0, 30)} · rsvp →
        </div>
      </div>
    </div>
  );
}

/* ── PAINTED — watercolor cocktails, script header ── */
export function PaintedPoster(p: PosterProps) {
  const { rootRef, scale } = usePosterScale();
  const CORAL = p.palette?.accent ?? "#E0623E";
  const venue = shortVenue(p.address);
  return (
    <div ref={rootRef} role="img" aria-label={`poster for ${p.title}`} className={wrap} style={{ aspectRatio: "1 / 1", background: "#EFEBE0" }}>
      <style>{FONT}</style>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-full w-full" aria-hidden>
        {/* loose painterly cocktails — soft fills + wobbly ink outline */}
        <g strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* martini */}
          <g transform="translate(200 470)">
            <path d="M-78 -6H78L2 82Z" fill="#CDE86B" fillOpacity="0.7" stroke="#7A8C3A" strokeWidth="4" />
            <path d="M2 82v96 M-40 182H44" stroke="#7A8C3A" strokeWidth="4" />
            <circle cx="0" cy="30" r="12" fill="#8FB03A" stroke="#5c6b28" strokeWidth="2" />
            <path d="M-40 40l70 -48" stroke="#5c6b28" strokeWidth="2" />
          </g>
          {/* coupe */}
          <g transform="translate(420 420)">
            <path d="M-70 0C-70 60 -20 78 0 80 C20 78 70 60 70 0Z" fill="#F2B8C6" fillOpacity="0.7" stroke="#C24C6A" strokeWidth="4" />
            <path d="M0 80v90 M-42 174H42" stroke="#C24C6A" strokeWidth="4" />
            <path d="M-40 26q40 26 80 0" stroke="#C24C6A" strokeWidth="2" />
          </g>
          {/* tall highball */}
          <g transform="translate(560 500)">
            <path d="M-34 -30H34L26 130H-26Z" fill="#F6D57A" fillOpacity="0.7" stroke="#C79A2E" strokeWidth="4" />
            <path d="M0 -30V-84 M-14 -80q14 -18 28 0" stroke="#C79A2E" strokeWidth="3" />
            <circle cx="0" cy="60" r="10" fill="#E0623E" stroke="#a3402a" strokeWidth="2" />
          </g>
        </g>
        {/* wobbly ink swashes */}
        <path d="M120 300q60 -30 120 0" stroke={CORAL} strokeWidth="3" fill="none" opacity="0.6" />
      </svg>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: SIZE, height: SIZE, transform: `scale(${scale})` }}>
        <div className="ft-script" style={{ position: "absolute", top: 80, left: 40, right: 40, textAlign: "center", fontSize: p.title.length > 16 ? 84 : 108, lineHeight: 0.92, color: CORAL, fontWeight: 700 }}>
          {p.title}
        </div>
        <div className="ft-cav" style={{ position: "absolute", top: 250, right: 70, width: 220, fontSize: 30, color: "#7A8C3A", lineHeight: 1.1, textAlign: "right" }}>
          …time to have a drink (or two)!
        </div>
        <div className="ft-mono" style={{ position: "absolute", bottom: 52, left: 0, right: 0, textAlign: "center", fontSize: 16, color: CORAL, letterSpacing: "0.14em", textTransform: "uppercase", lineHeight: 1.9 }}>
          {fmtDate(p.startsAt)} at {fmtTime(p.startsAt)}<br />{(venue || "our humble abode").slice(0, 30)} · rsvp →
        </div>
      </div>
    </div>
  );
}
