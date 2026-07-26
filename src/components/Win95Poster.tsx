"use client";

import type { PosterProps } from "./Poster";
import { shortVenue } from "@/lib/poster-art";
import { POSTER_SIZE as SIZE, fmtDate, fmtTime, usePosterScale } from "./poster-kit";

/** WIN95 template — a y2k "PARTY ALERT!" dialog box on a candy gradient.
 *  Nostalgia bait. Code-drawn. */

const FONT = `
@import url('https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@500;700&family=Space+Grotesk:wght@400;500;700&display=swap');
.w9-pix{ font-family:'Pixelify Sans', sans-serif; }
.w9-sans{ font-family:'Space Grotesk', sans-serif; }
`;

const GRAY = "#c8c8c0";

export default function Win95Poster(p: PosterProps) {
  const { rootRef, scale } = usePosterScale();
  const accent = p.palette?.accent ?? "#FF6EC7";
  const accentB = p.palette?.accentB ?? "#8A5CF6";
  const venue = shortVenue(p.address);

  const bevelOut = `inset -3px -3px 0 #7a7a72, inset 3px 3px 0 #ffffff`;
  const bevelIn = `inset 3px 3px 0 #7a7a72, inset -3px -3px 0 #ffffff`;

  return (
    <div ref={rootRef} role="img" aria-label={`poster for ${p.title}`} className="relative w-full overflow-hidden" style={{ aspectRatio: "1 / 1" }}>
      <style>{FONT}</style>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <linearGradient id="w9bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={accent} /><stop offset="100%" stopColor={accentB} />
          </linearGradient>
        </defs>
        <rect width={SIZE} height={SIZE} fill="url(#w9bg)" />
        {/* faint sparkle grid */}
        {Array.from({ length: 40 }, (_, i) => {
          const x = (i * 137) % SIZE, y = (i * 211) % SIZE;
          return <text key={i} x={x} y={y} fill="#ffffff" opacity="0.18" fontSize="18">✦</text>;
        })}
      </svg>

      <div className="absolute left-0 top-0 origin-top-left" style={{ width: SIZE, height: SIZE, transform: `scale(${scale})` }}>
        {/* the window */}
        <div style={{ position: "absolute", left: 70, top: 96, width: SIZE - 140, background: GRAY, boxShadow: bevelOut, padding: 5 }}>
          {/* title bar */}
          <div className="w9-pix" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "linear-gradient(90deg,#000082,#1084d0)", color: "#fff", padding: "8px 10px", fontSize: 22, letterSpacing: "0.04em" }}>
            <span>⚠ party alert!</span>
            <span style={{ display: "flex", gap: 5 }}>
              {["_", "▢", "✕"].map((c) => (
                <span key={c} style={{ background: GRAY, color: "#000", width: 26, height: 24, display: "inline-flex", alignItems: "center", justifyContent: "center", boxShadow: bevelOut, fontSize: 14 }}>{c}</span>
              ))}
            </span>
          </div>
          {/* body */}
          <div className="w9-sans" style={{ padding: "26px 26px 30px", color: "#111" }}>
            <p style={{ fontSize: 20, marginBottom: 16, fontWeight: 500 }}>grab your flip phones and join us for…</p>
            <p style={{ fontFamily: "'Pixelify Sans',sans-serif", fontSize: 46, lineHeight: 1, fontWeight: 700, textTransform: "uppercase", marginBottom: 20 }}>{p.title}</p>
            <div style={{ fontSize: 19, lineHeight: 1.9, marginBottom: 22 }}>
              <div><b>WHEN:</b> {fmtDate(p.startsAt)} · {fmtTime(p.startsAt)}</div>
              <div><b>WHERE:</b> {venue || "rsvp for the addy"}</div>
              <div><b>DRESS:</b> {p.byob ? "y2k · byob" : "come as you are"}</div>
            </div>
            {/* yes button + cursor */}
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <span className="w9-sans" style={{ display: "inline-block", background: GRAY, boxShadow: bevelOut, padding: "10px 34px", fontSize: 20, fontWeight: 700 }}>Yes ✓</span>
              <span className="w9-sans" style={{ background: GRAY, boxShadow: bevelIn, padding: "10px 22px", fontSize: 20, color: "#555" }}>maybe</span>
              <span style={{ fontSize: 30, transform: "rotate(8deg)", marginLeft: 6 }}>🖱</span>
            </div>
          </div>
        </div>
        <div className="w9-pix" style={{ position: "absolute", bottom: 40, left: 0, right: 0, textAlign: "center", color: "#fff", fontSize: 18, textShadow: "2px 2px 0 rgba(0,0,0,0.35)" }}>
          ✦ offline.exe · tap Yes to rsvp ✦
        </div>
      </div>
    </div>
  );
}
