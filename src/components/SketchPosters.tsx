"use client";

import type { PosterProps } from "./Poster";
import { shortVenue } from "@/lib/poster-art";
import { POSTER_SIZE as SIZE, fmtDate, fmtTime, usePosterScale } from "./poster-kit";

/** The sketch/type template family — six looks where DRAWN is the point
 *  (the refs themselves are line art or pure type): blue brunch · queen
 *  card · handwritten · picnic · cake sketch · pizza sketch. Code only. */

const FONT = `
@import url('https://fonts.googleapis.com/css2?family=Bodoni+Moda:opsz,wght@6..96,700;6..96,800&family=Gochi+Hand&family=Dancing+Script:wght@600&family=Caveat:wght@600;700&family=Archivo:wght@800&family=IBM+Plex+Mono:wght@400;500&display=swap');
.sk-bodoni{ font-family:'Bodoni Moda', serif; }
.sk-hand{ font-family:'Gochi Hand', cursive; }
.sk-script{ font-family:'Dancing Script', cursive; }
.sk-cav{ font-family:'Caveat', cursive; }
.sk-head{ font-family:'Archivo', sans-serif; font-weight:800; }
.sk-mono{ font-family:'IBM Plex Mono', monospace; }
`;

const wrap = "relative w-full overflow-hidden";

/* ── BLUE BRUNCH — cobalt tall serif, arrows, starbursts, checker footer ── */
export function BrunchBluePoster(p: PosterProps) {
  const { rootRef, scale } = usePosterScale();
  const BLUE = p.palette?.accent ?? "#2247B8";
  const CREAM = "#F4EFE3";
  const venue = shortVenue(p.address);
  const words = p.title.trim().split(/\s+/);
  return (
    <div ref={rootRef} role="img" aria-label={`poster for ${p.title}`} className={wrap} style={{ aspectRatio: "1 / 1", background: CREAM }}>
      <style>{FONT}</style>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-full w-full" aria-hidden>
        {/* spiky starbursts */}
        {[[70, 64, 46], [656, 250, 56], [120, 250, 26]].map(([x, y, r], i) => (
          <polygon key={i} points={Array.from({ length: 16 }, (_, k) => { const rr = k % 2 ? Number(r) * 0.38 : Number(r); const a = (k / 16) * Math.PI * 2; return `${(Number(x) + Math.cos(a) * rr).toFixed(0)},${(Number(y) + Math.sin(a) * rr).toFixed(0)}`; }).join(" ")} fill={BLUE} />
        ))}
        {/* arrow ↘ */}
        <path d="M 84 200 L 148 258 M 148 258 L 118 252 M 148 258 L 142 228" fill="none" stroke={BLUE} strokeWidth="7" strokeLinecap="round" />
        {/* checker footer */}
        {Array.from({ length: 24 }, (_, c) =>
          [0, 1].map((r) =>
            (c + r) % 2 === 0 ? (
              <rect key={`${c}${r}`} x={c * 30} y={SIZE - 60 + r * 30} width="30" height="30" fill={BLUE} />
            ) : null,
          ),
        )}
      </svg>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: SIZE, height: SIZE, transform: `scale(${scale})`, color: BLUE }}>
        <div className="sk-mono" style={{ position: "absolute", top: 42, left: 0, right: 0, textAlign: "center", fontSize: 17, letterSpacing: "0.22em", textTransform: "uppercase" }}>
          you are invited to our
        </div>
        <div className="sk-bodoni" style={{ position: "absolute", top: 76, left: 40, right: 40, textAlign: "center", fontWeight: 800, fontSize: words.join("").length > 14 ? 96 : 120, lineHeight: 0.98, textTransform: "uppercase", letterSpacing: "0.01em" }}>
          {words.map((w, i) => (<div key={i}>{w}</div>))}
        </div>
        <div className="sk-head" style={{ position: "absolute", top: 430, left: 70, fontSize: 24, textTransform: "uppercase", letterSpacing: "0.06em" }}>
          when:
          <div style={{ borderTop: `3px solid ${BLUE}`, marginTop: 6, paddingTop: 10, fontWeight: 400, fontFamily: "'IBM Plex Mono',monospace", fontSize: 21, lineHeight: 1.5 }}>
            {fmtDate(p.startsAt)}<br />{fmtTime(p.startsAt)}
          </div>
        </div>
        <div className="sk-head" style={{ position: "absolute", top: 430, right: 70, width: 240, fontSize: 24, textTransform: "uppercase", letterSpacing: "0.06em", textAlign: "left" }}>
          where:
          <div style={{ borderTop: `3px solid ${BLUE}`, marginTop: 6, paddingTop: 10, fontWeight: 400, fontFamily: "'IBM Plex Mono',monospace", fontSize: 21, lineHeight: 1.5 }}>
            {(venue || "address on rsvp").toUpperCase()}
          </div>
        </div>
        <div className="sk-mono" style={{ position: "absolute", bottom: 84, left: 70, fontSize: 17, background: BLUE, color: CREAM, padding: "6px 14px", letterSpacing: "0.1em", textTransform: "uppercase" }}>
          rsvp: tap the poster
        </div>
      </div>
    </div>
  );
}

/* ── QUEEN CARD — playing-card frame, red line-art martini + dice ── */
export function PlayingCardPoster(p: PosterProps) {
  const { rootRef, scale } = usePosterScale();
  const RED = p.palette?.accent ?? "#A32C21";
  const venue = shortVenue(p.address);
  return (
    <div ref={rootRef} role="img" aria-label={`poster for ${p.title}`} className={wrap} style={{ aspectRatio: "1 / 1", background: "#F5F1E8" }}>
      <style>{FONT}</style>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-full w-full" aria-hidden stroke={RED} fill="none">
        {/* the card frame */}
        <rect x="76" y="40" width={SIZE - 152} height={SIZE - 80} rx="26" strokeWidth="3" />
        <rect x="90" y="54" width={SIZE - 180} height={SIZE - 108} rx="18" strokeWidth="1.5" />
        {/* corners: Q ♥ */}
        <text x="104" y="112" fill={RED} stroke="none" fontSize="52" fontFamily="'Bodoni Moda',serif" fontWeight="700">Q</text>
        <text x="108" y="156" fill={RED} stroke="none" fontSize="34">♥</text>
        <g transform={`rotate(180 ${SIZE / 2} ${SIZE / 2})`}>
          <text x="104" y="112" fill={RED} stroke="none" fontSize="52" fontFamily="'Bodoni Moda',serif" fontWeight="700">Q</text>
          <text x="108" y="156" fill={RED} stroke="none" fontSize="34">♥</text>
        </g>
        {/* line-art martini, olives on a pick */}
        <g strokeWidth="4" strokeLinecap="round" transform="translate(150 210)">
          <path d="M 0 0 H 170 L 85 96 Z" />
          <path d="M 85 96 V 220 M 30 224 H 140" />
          <circle cx="70" cy="34" r="12" fill={RED} fillOpacity="0.2" />
          <circle cx="94" cy="26" r="12" fill={RED} fillOpacity="0.2" />
          <path d="M 52 48 L 118 6" />
        </g>
        {/* dice */}
        <g strokeWidth="3.5" transform="translate(430 150) rotate(14)">
          <rect x="0" y="0" width="76" height="76" rx="12" />
          {[[19, 19], [57, 19], [38, 38], [19, 57], [57, 57]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="6" fill={RED} stroke="none" />)}
        </g>
        <g strokeWidth="3.5" transform="translate(492 262) rotate(-10)">
          <rect x="0" y="0" width="62" height="62" rx="10" />
          {[[18, 18], [44, 44]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="6" fill={RED} stroke="none" />)}
        </g>
        {/* slot machine, tiny */}
        <g strokeWidth="3.5" transform="translate(452 430)">
          <rect x="0" y="0" width="120" height="130" rx="10" />
          <rect x="14" y="20" width="92" height="42" rx="6" />
          <path d="M 30 62 V 20 M 62 62 V 20 M 120 30 h 22 v 34" />
          <circle cx="146" cy="70" r="9" fill={RED} stroke="none" />
          <rect x="24" y="82" width="72" height="26" rx="6" />
        </g>
        {/* sparkles */}
        {[[210, 160], [370, 130], [420, 360]].map(([x, y], i) => (
          <path key={i} d={`M ${x} ${Number(y) - 12} L ${Number(x) + 3} ${Number(y) - 3} L ${Number(x) + 12} ${y} L ${Number(x) + 3} ${Number(y) + 3} L ${x} ${Number(y) + 12} L ${Number(x) - 3} ${Number(y) + 3} L ${Number(x) - 12} ${y} L ${Number(x) - 3} ${Number(y) - 3} Z`} fill={RED} stroke="none" />
        ))}
      </svg>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: SIZE, height: SIZE, transform: `scale(${scale})`, color: RED }}>
        <div className="sk-bodoni" style={{ position: "absolute", top: 452, left: 130, width: 290, fontSize: p.title.length > 16 ? 40 : 52, fontWeight: 800, lineHeight: 1.02, textTransform: "uppercase" }}>
          {p.title}
        </div>
        <div className="sk-mono" style={{ position: "absolute", bottom: 66, left: 130, fontSize: 16, letterSpacing: "0.08em", textTransform: "uppercase", lineHeight: 1.8 }}>
          {fmtDate(p.startsAt)} · {fmtTime(p.startsAt)}<br />{(venue || "the table is set").slice(0, 30)} · rsvp →
        </div>
      </div>
    </div>
  );
}

/* ── HANDWRITTEN — butter paper, blue scrawl, wine-bottle sketch ── */
export function HandwrittenPoster(p: PosterProps) {
  const { rootRef, scale } = usePosterScale();
  const BLUE = p.palette?.accent ?? "#2B4CC0";
  const venue = shortVenue(p.address);
  return (
    <div ref={rootRef} role="img" aria-label={`poster for ${p.title}`} className={wrap} style={{ aspectRatio: "1 / 1", background: "#FAF3C8" }}>
      <style>{FONT}</style>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-full w-full" aria-hidden stroke={BLUE} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* hand-ruled border, slightly wobbly */}
        <path d="M 46 42 Q 360 34 676 44 L 672 676 Q 360 686 48 674 Z" strokeWidth="2.5" />
        {/* wine bottle + glasses + flowers, bottom right */}
        <g strokeWidth="3" transform="translate(300 430)">
          <path d="M 80 0 V 46 Q 80 66 66 80 Q 52 96 52 130 V 232 Q 52 244 66 244 H 128 Q 142 244 142 232 V 130 Q 142 96 128 80 Q 114 66 114 46 V 0 Z" />
          <rect x="76" y="-18" width="42" height="20" rx="4" />
          <path d="M 62 130 h 70 M 62 196 h 70" strokeWidth="1.6" />
          {/* glasses */}
          <path d="M -66 130 q 0 56 30 60 v 48 M -96 240 h 60 M -96 130 h 60 q 0 56 -30 60" />
          <path d="M -156 148 q 0 48 26 52 v 40 M -182 242 h 52 M -182 148 h 52 q 0 48 -26 52" />
          {/* flowers in a vase */}
          <path d="M 210 148 l -14 96 h 74 l -14 -96" />
          <path d="M 232 148 q -40 -60 -70 -44 M 238 142 q -6 -70 -40 -80 M 244 140 q 10 -66 48 -66 M 250 148 q 44 -50 66 -28" strokeWidth="2.5" />
          {[[162, 96], [196, 56], [248, 66], [300, 112]].map(([x, y], i) => (
            <g key={i}>{[0, 60, 120, 180, 240, 300].map((d) => <ellipse key={d} cx={x} cy={Number(y) - 10} rx="4.5" ry="10" transform={`rotate(${d} ${x} ${y})`} strokeWidth="2" />)}</g>
          ))}
        </g>
      </svg>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: SIZE, height: SIZE, transform: `scale(${scale})`, color: BLUE }}>
        <div className="sk-hand" style={{ position: "absolute", top: 76, left: 80, right: 80, textAlign: "center", fontSize: p.title.length > 16 ? 58 : 74, lineHeight: 1.05, textTransform: "uppercase", letterSpacing: "0.06em", transform: "rotate(-2deg)" }}>
          {p.title}
        </div>
        <div className="sk-hand" style={{ position: "absolute", top: 232, left: 120, right: 120, textAlign: "center", fontSize: 27, lineHeight: 1.55, textTransform: "uppercase", letterSpacing: "0.08em" }}>
          {p.finePrint || "let's just spend the day together and eat and be together"}
        </div>
        <div className="sk-hand" style={{ position: "absolute", top: 430, left: 76, fontSize: 24, textTransform: "uppercase", letterSpacing: "0.06em", lineHeight: 2 }}>
          <span style={{ borderBottom: `2px solid ${BLUE}` }}>you are invited</span><br />
          {fmtDate(p.startsAt)}<br />{fmtTime(p.startsAt)}<br />{(venue || "our place").slice(0, 16)}
        </div>
        <div className="sk-hand" style={{ position: "absolute", bottom: 54, left: 0, right: 0, textAlign: "center", fontSize: 22, textTransform: "uppercase", letterSpacing: "0.1em" }}>
          a come-and-go all day hang · rsvp →
        </div>
      </div>
    </div>
  );
}

/* ── PICNIC — green split + gingham runner + food doodles ── */
export function PicnicPoster(p: PosterProps) {
  const { rootRef, scale } = usePosterScale();
  const GREEN = p.palette?.accent ?? "#3E5B33";
  const RED = "#C24438";
  const venue = shortVenue(p.address);
  return (
    <div ref={rootRef} role="img" aria-label={`poster for ${p.title}`} className={wrap} style={{ aspectRatio: "1 / 1", background: GREEN }}>
      <style>{FONT}</style>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-full w-full" aria-hidden>
        {/* the gingham runner down the right */}
        <g transform="translate(430 0) rotate(4)">
          <rect x="0" y="-40" width="260" height="820" fill="#F6F1E4" />
          {Array.from({ length: 7 }, (_, c) => <rect key={`v${c}`} x={c * 40} y={-40} width="20" height="820" fill={RED} opacity="0.45" />)}
          {Array.from({ length: 21 }, (_, r) => <rect key={`h${r}`} x={0} y={-40 + r * 40} width="260" height="20" fill={RED} opacity="0.45" />)}
        </g>
        {/* food doodles on the runner */}
        <g stroke="#3E2A20" strokeWidth="3" fill="#F6F1E4" transform="translate(470 90) rotate(4)" strokeLinecap="round">
          <ellipse cx="60" cy="30" rx="52" ry="22" />
          <path d="M 20 26 q 40 -14 80 0" fill="none" />
          <circle cx="46" cy="120" r="26" fill="#E8B90B" />
          <path d="M 30 112 q 16 18 32 0" fill="none" />
          <ellipse cx="130" cy="150" rx="30" ry="18" fill="#C24438" />
          <path d="M 60 230 l 60 -18 l 8 44 l -60 16 z" fill="#7CB518" />
          <circle cx="140" cy="260" r="18" fill="#C24438" />
          <path d="M 140 242 q 6 -12 16 -14" fill="none" />
          <ellipse cx="60" cy="330" rx="40" ry="16" />
          <path d="M 26 326 h 68" fill="none" strokeWidth="1.6" />
          <path d="M 40 420 q 30 -30 60 0 q -30 30 -60 0" fill="#E8B90B" />
          <circle cx="130" cy="420" r="14" fill="#7CB518" />
          <circle cx="60" cy="500 " r="22" fill="#F6F1E4" />
          <path d="M 44 500 a 16 16 0 0 0 32 0" fill="none" />
        </g>
      </svg>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: SIZE, height: SIZE, transform: `scale(${scale})`, color: "#F6F1E4" }}>
        <div className="sk-hand" style={{ position: "absolute", top: 70, left: 56, fontSize: 76, lineHeight: 1.05, textTransform: "uppercase", width: 330 }}>
          {p.title}
        </div>
        {/* arrow to the runner */}
        <div className="sk-hand" style={{ position: "absolute", top: 360, left: 60, fontSize: 30, lineHeight: 1.5 }}>
          join us ↷
        </div>
        <div className="sk-hand" style={{ position: "absolute", bottom: 150, left: 56, fontSize: 30, lineHeight: 1.7 }}>
          {fmtDate(p.startsAt)}<br />from {fmtTime(p.startsAt)}
        </div>
        <div className="sk-mono" style={{ position: "absolute", bottom: 62, left: 56, fontSize: 15, letterSpacing: "0.1em", textTransform: "uppercase", lineHeight: 1.8 }}>
          {(venue || "location to be defined").slice(0, 24)}<br />{p.byob ? "bring a dish · byob" : "blankets provided"} · rsvp →
        </div>
      </div>
    </div>
  );
}

/* ── CAKE SKETCH — cream, blue script, sketched bow cake ── */
export function CakeSketchPoster(p: PosterProps) {
  const { rootRef, scale } = usePosterScale();
  const BLUE = p.palette?.accent ?? "#2B4CC0";
  const venue = shortVenue(p.address);
  return (
    <div ref={rootRef} role="img" aria-label={`poster for ${p.title}`} className={wrap} style={{ aspectRatio: "1 / 1", background: "#F3EFE4" }}>
      <style>{FONT}</style>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-full w-full" aria-hidden stroke={BLUE} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* string lights across the top */}
        <path d="M 40 60 Q 200 110 360 66 Q 520 110 680 60" strokeWidth="2.5" />
        {[110, 220, 360, 500, 610].map((x, i) => <circle key={i} cx={x} cy={i % 2 ? 96 : 84} r="7" fill={BLUE} fillOpacity="0.25" strokeWidth="2" />)}
        {/* the sketched two-tier bow cake */}
        <g transform="translate(360 430)" strokeWidth="3.5">
          <path d="M -150 120 h 300 M -130 120 v 16 h 260 v -16" strokeWidth="3" />
          <path d="M -110 120 V 40 Q -110 26 -96 26 H 96 Q 110 26 110 40 V 120" />
          <path d="M -110 52 q 28 20 55 0 q 28 20 55 0 q 28 20 55 0 q 28 20 55 0" strokeWidth="2.5" />
          <path d="M -76 26 V -48 Q -76 -60 -62 -60 H 62 Q 76 -60 76 -48 V 26" />
          <path d="M -76 -30 q 25 16 50 0 q 26 16 51 0 q 26 16 51 0" strokeWidth="2.5" />
          {/* the bow on top */}
          <path d="M 0 -74 C -34 -104 -60 -92 -50 -70 C -44 -56 -18 -60 0 -74 C 34 -104 60 -92 50 -70 C 44 -56 18 -60 0 -74" strokeWidth="3" />
          <path d="M -6 -70 l -12 34 M 6 -70 l 12 34" strokeWidth="2.5" />
          {/* cherries around the base */}
          {[-130, -60, 60, 130].map((x, i) => <circle key={i} cx={x} cy={148} r="8" fill={BLUE} fillOpacity="0.2" strokeWidth="2.5" />)}
        </g>
        {/* sparkles */}
        {[[150, 210], [560, 190], [600, 420], [120, 430]].map(([x, y], i) => (
          <path key={i} d={`M ${x} ${Number(y) - 12} L ${Number(x) + 3} ${Number(y) - 3} L ${Number(x) + 12} ${y} L ${Number(x) + 3} ${Number(y) + 3} L ${x} ${Number(y) + 12} L ${Number(x) - 3} ${Number(y) + 3} L ${Number(x) - 12} ${y} L ${Number(x) - 3} ${Number(y) - 3} Z`} fill={BLUE} stroke="none" />
        ))}
      </svg>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: SIZE, height: SIZE, transform: `scale(${scale})`, color: BLUE }}>
        <div className="sk-script" style={{ position: "absolute", top: 118, left: 60, right: 60, textAlign: "center", fontSize: p.title.length > 16 ? 66 : 84, lineHeight: 1 }}>
          {p.title}
        </div>
        <div className="sk-mono" style={{ position: "absolute", top: 238, left: 0, right: 0, textAlign: "center", fontSize: 15, letterSpacing: "0.22em", textTransform: "uppercase" }}>
          the super awesome {p.finePrint ? p.finePrint.slice(0, 22) : "get-together"}
        </div>
        <div className="sk-mono" style={{ position: "absolute", bottom: 52, left: 0, right: 0, textAlign: "center", fontSize: 16, letterSpacing: "0.14em", textTransform: "uppercase", lineHeight: 1.9 }}>
          {fmtDate(p.startsAt)} from {fmtTime(p.startsAt)}{venue ? ` at ${venue.slice(0, 18)}` : ""}<br />
          <span style={{ borderBottom: `1.5px solid ${BLUE}` }}>rsvp → tap the poster</span>
        </div>
      </div>
    </div>
  );
}

/* ── PIZZA SKETCH — ink line trio, script header ── */
export function PizzaSketchPoster(p: PosterProps) {
  const { rootRef, scale } = usePosterScale();
  const INK = "#211D17";
  const venue = shortVenue(p.address);
  return (
    <div ref={rootRef} role="img" aria-label={`poster for ${p.title}`} className={wrap} style={{ aspectRatio: "1 / 1", background: "#F5F2EA" }}>
      <style>{FONT}</style>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-full w-full" aria-hidden stroke={INK} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* three sketched friends around a table, clinking */}
        <g transform="translate(360 400)" strokeWidth="3">
          {/* table + pizza */}
          <ellipse cx="0" cy="96" rx="180" ry="46" />
          <circle cx="0" cy="86" r="62" />
          <path d="M -44 42 L 44 130 M 44 42 L -44 130 M -62 86 H 62" strokeWidth="2" />
          {[[-24, 66], [22, 70], [0, 104], [-30, 100], [30, 102]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" fill={INK} fillOpacity="0.15" strokeWidth="2" />)}
          {/* left friend */}
          <circle cx="-170" cy="-40" r="34" />
          <path d="M -186 -50 q 6 -10 14 -2 M -164 -50 q 6 -10 14 -2 M -180 -26 q 10 10 22 0" strokeWidth="2.5" />
          <path d="M -196 -6 Q -206 60 -180 66 M -144 -10 Q -120 20 -92 6" />
          <path d="M -196 -14 q -18 26 -8 60" strokeWidth="2.5" />
          {/* right friend */}
          <circle cx="170" cy="-44" r="34" />
          <path d="M 154 -54 q 6 -10 14 -2 M 178 -54 q 6 -10 14 -2 M 158 -30 q 12 10 24 0" strokeWidth="2.5" />
          <path d="M 196 -10 Q 208 56 182 64 M 144 -14 Q 118 16 94 2" />
          {/* middle friend, behind */}
          <circle cx="0" cy="-84" r="32" />
          <path d="M -14 -92 q 6 -8 12 -2 M 6 -92 q 6 -8 12 -2 M -12 -72 q 12 10 24 0" strokeWidth="2.5" />
          <path d="M -26 -50 Q -50 -20 -78 -8 M 26 -50 Q 50 -20 78 -12" />
          {/* raised glasses meeting */}
          <path d="M -84 -4 l 18 -34 h 18 M 84 -8 l -18 -34 h -18" strokeWidth="2.5" />
          <path d="M -66 -50 h 26 l -6 22 h -14 z M 66 -54 h -26 l 6 22 h 14 z" fill={INK} fillOpacity="0.08" />
        </g>
        {/* sparkles + bunting */}
        <path d="M 60 120 q 150 60 300 22 q 150 -38 300 10" strokeWidth="2" opacity="0.5" />
      </svg>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: SIZE, height: SIZE, transform: `scale(${scale})`, color: INK }}>
        <div className="sk-cav" style={{ position: "absolute", top: 64, left: 60, right: 60, textAlign: "center", fontSize: p.title.length > 16 ? 74 : 92, lineHeight: 0.95, fontWeight: 700 }}>
          {p.title}
        </div>
        <div className="sk-cav" style={{ position: "absolute", top: 196, left: 0, right: 0, textAlign: "center", fontSize: 34, color: INK }}>
          {p.finePrint || "come slice with us"}
        </div>
        <div className="sk-mono" style={{ position: "absolute", bottom: 56, left: 0, right: 0, textAlign: "center", fontSize: 16, letterSpacing: "0.18em", textTransform: "uppercase", lineHeight: 1.9 }}>
          {fmtDate(p.startsAt)} at {fmtTime(p.startsAt)}<br />{(venue || "the usual place").slice(0, 28)} · rsvp →
        </div>
      </div>
    </div>
  );
}
