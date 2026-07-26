"use client";

import type { PosterProps } from "./Poster";
import { shortVenue } from "@/lib/poster-art";
import { POSTER_SIZE as SIZE, fmtDate, fmtTime, usePosterScale } from "./poster-kit";

/** The photo-cutout template family — each one is built around a REAL
 *  photographed object from the baked asset pack (public/cutouts/*, generated
 *  once, shipped static). Zero runtime API calls. Four distinct looks:
 *  newspaper · disco cup · one night only · hotline. */

const FONT = `
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,800;1,600&family=Cormorant+Garamond:wght@500;600&family=Caveat:wght@700&family=Ultra&family=Archivo:wght@800;900&family=IBM+Plex+Mono:wght@400;500&display=swap');
.rp-serif{ font-family:'Playfair Display', serif; }
.rp-corm{ font-family:'Cormorant Garamond', serif; }
.rp-hand{ font-family:'Caveat', cursive; }
.rp-slab{ font-family:'Ultra', serif; }
.rp-head{ font-family:'Archivo', sans-serif; font-weight:900; }
.rp-mono{ font-family:'IBM Plex Mono', monospace; }
`;

const wrap = "relative w-full overflow-hidden";

/* ── NEWSPAPER — martini cheers printed on a vintage front page ── */
export function NewspaperPoster(p: PosterProps) {
  const { rootRef, scale } = usePosterScale();
  const red = p.palette?.accent ?? "#B3402E";
  const venue = shortVenue(p.address);
  const photo = (p.photos ?? [])[0];
  return (
    <div ref={rootRef} role="img" aria-label={`poster for ${p.title}`} className={wrap} style={{ aspectRatio: "1 / 1" }}>
      <style>{FONT}</style>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/cutouts/newsprint.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: SIZE, height: SIZE, transform: `scale(${scale})` }}>
        {/* masthead */}
        <div className="rp-serif" style={{ position: "absolute", top: 26, left: 0, right: 0, textAlign: "center", fontSize: 54, fontWeight: 800, color: "#1c1a15", borderBottom: "3px double #1c1a15", margin: "0 46px", paddingBottom: 8 }}>
          The Offline Times
        </div>
        <div className="rp-mono" style={{ position: "absolute", top: 104, left: 46, right: 46, display: "flex", justifyContent: "space-between", fontSize: 13, color: "#1c1a15", textTransform: "uppercase", letterSpacing: "0.06em" }}>
          <span>vol. ✶</span><span>{fmtDate(p.startsAt)}</span><span>{p.spotsLeft > 0 ? `${p.spotsLeft} left` : "sold out"}</span>
        </div>
        {/* the photo — host pic or the martini cheers cutout, as a printed plate */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo ?? "/cutouts/martini-cheers.jpg"}
          alt=""
          style={{ position: "absolute", top: 150, left: 130, width: 460, height: 380, objectFit: "cover", filter: "grayscale(1) contrast(1.12) sepia(0.18)", border: "2px solid #1c1a15", mixBlendMode: "multiply" }}
        />
        {/* the headline scrawled in red script over the plate */}
        <div className="rp-hand" style={{ position: "absolute", top: 420, left: 40, right: 40, textAlign: "center", fontSize: p.title.length > 18 ? 84 : 104, lineHeight: 0.85, color: red, transform: "rotate(-5deg)" }}>
          {p.title}
        </div>
        <div className="rp-serif" style={{ position: "absolute", bottom: 56, left: 0, right: 0, textAlign: "center", fontSize: 27, fontStyle: "italic", color: "#1c1a15" }}>
          {fmtTime(p.startsAt)}{venue ? ` — ${venue}` : ""} · rsvp inside →
        </div>
      </div>
    </div>
  );
}

/* ── DISCO CUP — cream, black bow, gold disco balls, coupe girl centrepiece ── */
export function DiscoCupPoster(p: PosterProps) {
  const { rootRef, scale } = usePosterScale();
  const venue = shortVenue(p.address);
  const photo = (p.photos ?? [])[0];
  const INK = "#4a4237";
  return (
    <div ref={rootRef} role="img" aria-label={`poster for ${p.title}`} className={wrap} style={{ aspectRatio: "1 / 1", background: "#F2EDE2" }}>
      <style>{FONT}</style>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: SIZE, height: SIZE, transform: `scale(${scale})` }}>
        {/* gold disco balls crowding the corners, printed via multiply */}
        {[
          { x: -70, y: -66, s: 210 }, { x: 590, y: -80, s: 220 }, { x: -84, y: 560, s: 230 }, { x: 596, y: 540, s: 220 }, { x: 250, y: -104, s: 180 }, { x: 610, y: 250, s: 150 }, { x: -60, y: 260, s: 150 },
        ].map((b, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src="/cutouts/discoball-gold.jpg" alt="" style={{ position: "absolute", left: b.x, top: b.y, width: b.s, height: b.s, objectFit: "cover", mixBlendMode: "multiply", filter: "contrast(1.05)" }} />
        ))}
        {/* black bow at the top */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/cutouts/bow-black.jpg" alt="" style={{ position: "absolute", top: 30, left: 285, width: 150, mixBlendMode: "multiply" }} />
        {/* letter-spaced serif title */}
        <div className="rp-corm" style={{ position: "absolute", top: 128, left: 60, right: 60, textAlign: "center", fontSize: p.title.length > 16 ? 44 : 56, letterSpacing: "0.32em", textTransform: "uppercase", color: INK, lineHeight: 1.25 }}>
          {p.title}
        </div>
        {/* the centrepiece — host photo in an oval, or the coupe girl */}
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" style={{ position: "absolute", top: 268, left: 235, width: 250, height: 300, objectFit: "cover", borderRadius: "50% / 42%", filter: "sepia(0.35) contrast(1.05)", border: `2px solid ${INK}` }} />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/cutouts/coupe-girl.jpg" alt="" style={{ position: "absolute", top: 252, left: 240, width: 240, height: 320, objectFit: "cover", mixBlendMode: "multiply", filter: "sepia(0.3) contrast(1.05)" }} />
        )}
        {/* details, centred small caps */}
        <div className="rp-mono" style={{ position: "absolute", top: 596, left: 0, right: 0, textAlign: "center", fontSize: 14, letterSpacing: "0.3em", color: INK, textTransform: "uppercase", lineHeight: 2 }}>
          · {venue || "address on rsvp"} ·<br />· {fmtDate(p.startsAt)} — {fmtTime(p.startsAt)} ·
        </div>
        <div className="rp-serif" style={{ position: "absolute", bottom: 24, left: 0, right: 0, textAlign: "center", fontSize: 22, fontStyle: "italic", color: INK }}>
          see you there ♥
        </div>
      </div>
    </div>
  );
}

/* ── ONE NIGHT ONLY — deep red, hanging silver disco balls, cream slab type ── */
export function DiscoRedPoster(p: PosterProps) {
  const { rootRef, scale } = usePosterScale();
  const RED = p.palette?.accent ?? "#A32C21";
  const CREAM = "#EFE4CB";
  const venue = shortVenue(p.address);
  return (
    <div ref={rootRef} role="img" aria-label={`poster for ${p.title}`} className={wrap} style={{ aspectRatio: "1 / 1", background: RED }}>
      <style>{FONT}</style>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: SIZE, height: SIZE, transform: `scale(${scale})` }}>
        {/* hanging balls — screen blend flips the b/w photo to cream-on-red */}
        {[
          { x: 96, y: 120, s: 210, drop: 120 }, { x: 300, y: 40, s: 250, drop: 40 }, { x: 500, y: 150, s: 190, drop: 150 },
        ].map((b, i) => (
          <div key={i}>
            <div style={{ position: "absolute", left: b.x + b.s / 2, top: 0, width: 3, height: b.drop + 8, background: CREAM, opacity: 0.8 }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/cutouts/discoball.jpg" alt="" style={{ position: "absolute", left: b.x, top: b.drop, width: b.s, height: b.s, objectFit: "cover", mixBlendMode: "screen", filter: "grayscale(1) contrast(1.15) brightness(1.05)" }} />
          </div>
        ))}
        <div className="rp-head" style={{ position: "absolute", top: 400, left: 0, right: 0, textAlign: "center", fontSize: 26, letterSpacing: "0.24em", color: CREAM, textTransform: "uppercase" }}>
          one night only · {fmtDate(p.startsAt).replace(/,.*/, "")}
        </div>
        <div className="rp-slab" style={{ position: "absolute", top: 444, left: 40, right: 40, textAlign: "center", fontSize: p.title.length > 14 ? 84 : 108, lineHeight: 0.94, color: CREAM, textTransform: "uppercase", textShadow: "4px 4px 0 rgba(0,0,0,0.25)" }}>
          {p.title}
        </div>
        {/* dashed pill quip, like the ref's "will you survive?" */}
        <div className="rp-hand" style={{ position: "absolute", bottom: 84, left: 70, fontSize: 30, color: CREAM, border: `2px dashed ${CREAM}`, borderRadius: "50%", padding: "10px 22px", transform: "rotate(-8deg)" }}>
          {p.byob ? "byob!" : "dance like there is no tomorrow"}
        </div>
        <div className="rp-mono" style={{ position: "absolute", bottom: 44, right: 64, textAlign: "right", fontSize: 15, letterSpacing: "0.14em", color: CREAM, textTransform: "uppercase", lineHeight: 1.8 }}>
          {fmtTime(p.startsAt)} · {venue || "on rsvp"}<br />get on the floor → rsvp
        </div>
      </div>
    </div>
  );
}

/* ── HOTLINE — cobalt halftone, real rotary phone sticker, "who's calling" ── */
export function HotlinePoster(p: PosterProps) {
  const { rootRef, scale } = usePosterScale();
  const BLUE = p.palette?.accent ?? "#2247B8";
  const YELL = "#F5C518";
  const venue = shortVenue(p.address);
  return (
    <div ref={rootRef} role="img" aria-label={`poster for ${p.title}`} className={wrap} style={{ aspectRatio: "1 / 1", background: BLUE }}>
      <style>{FONT}</style>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-full w-full" aria-hidden>
        {/* halftone dot field */}
        {Array.from({ length: 14 }, (_, r) =>
          Array.from({ length: 14 }, (_, c) => (
            <circle key={`${r}${c}`} cx={26 + c * 52} cy={26 + r * 52} r={2.6} fill="#fff" opacity="0.22" />
          )),
        )}
        {/* the starburst behind the phone */}
        <polygon
          points={Array.from({ length: 24 }, (_, i) => {
            const r = i % 2 ? 130 : 230;
            const a = (i / 24) * Math.PI * 2;
            return `${(360 + Math.cos(a) * r).toFixed(0)},${(430 + Math.sin(a) * r * 0.9).toFixed(0)}`;
          }).join(" ")}
          fill={YELL}
        />
        {/* scattered sparkles */}
        {[[80, 120, "#FF5CA8"], [640, 100, "#7CE0C3"], [90, 600, "#F5C518"], [636, 590, "#FF5CA8"], [600, 320, "#7CE0C3"]].map(([x, y, c], i) => (
          <path key={i} d={`M ${x} ${Number(y) - 16} L ${Number(x) + 4} ${Number(y) - 4} L ${Number(x) + 16} ${y} L ${Number(x) + 4} ${Number(y) + 4} L ${x} ${Number(y) + 16} L ${Number(x) - 4} ${Number(y) + 4} L ${Number(x) - 16} ${y} L ${Number(x) - 4} ${Number(y) - 4} Z`} fill={String(c)} />
        ))}
      </svg>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: SIZE, height: SIZE, transform: `scale(${scale})` }}>
        {/* the yellow badge headline */}
        <div style={{ position: "absolute", top: 60, left: 110, right: 110, background: YELL, borderRadius: 999, padding: "16px 10px", textAlign: "center", transform: "rotate(-3deg)", boxShadow: "4px 5px 0 rgba(0,0,0,0.3)" }}>
          <span className="rp-head" style={{ fontSize: p.title.length > 14 ? 40 : 52, color: BLUE, textTransform: "uppercase", letterSpacing: "0.02em" }}>{p.title}</span>
        </div>
        {/* the real phone — white sticker chip, like a cutout glued on */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/cutouts/rotary-phone.jpg" alt="" style={{ position: "absolute", top: 300, left: 210, width: 300, height: 262, objectFit: "cover", border: "6px solid #fff", transform: "rotate(-4deg)", boxShadow: "6px 8px 0 rgba(0,0,0,0.3)" }} />
        <div className="rp-hand" style={{ position: "absolute", top: 232, right: 96, fontSize: 44, color: "#fff", transform: "rotate(6deg)" }}>
          who&apos;s calling????
        </div>
        <div className="rp-mono" style={{ position: "absolute", bottom: 48, left: 0, right: 0, textAlign: "center", fontSize: 17, letterSpacing: "0.12em", color: "#fff", textTransform: "uppercase", lineHeight: 1.9 }}>
          {fmtDate(p.startsAt)} · {fmtTime(p.startsAt)} · {venue || "on rsvp"}<br />
          pick up → rsvp {p.spotsLeft > 0 ? `· ${p.spotsLeft} lines open` : "· lines full"}
        </div>
      </div>
    </div>
  );
}
