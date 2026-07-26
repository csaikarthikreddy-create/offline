"use client";

import type { PosterProps } from "./Poster";
import { shortVenue } from "@/lib/poster-art";
import { POSTER_SIZE as SIZE, fmtTime, usePosterScale } from "./poster-kit";

/** VIEWFINDER template — a y2k digicam whose LCD holds the host photo (or a
 *  tint + title), with a burned-in date stamp. Camera-roll nostalgia. */

const FONT = `
@import url('https://fonts.googleapis.com/css2?family=VT323&family=Space+Grotesk:wght@500;700&display=swap');
.vf-lcd{ font-family:'VT323', monospace; }
.vf-sans{ font-family:'Space Grotesk', sans-serif; }
`;

export default function ViewfinderPoster(p: PosterProps) {
  const { rootRef, scale } = usePosterScale();
  const accent = p.palette?.accent ?? "#FF2D92";
  const accentB = p.palette?.accentB ?? "#7C3AED";
  const body = "#2c2f36";
  const venue = shortVenue(p.address);
  const photo = (p.photos ?? [])[0] ?? p.bgImage;
  const stamp = `${String(p.startsAt.getMonth() + 1).padStart(2, "0")}.${String(p.startsAt.getDate()).padStart(2, "0")}.${String(p.startsAt.getFullYear()).slice(2)}`;

  return (
    <div ref={rootRef} role="img" aria-label={`poster for ${p.title}`} className="relative w-full overflow-hidden" style={{ aspectRatio: "1 / 1" }}>
      <style>{FONT}</style>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <linearGradient id="vfShot" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor={accent} /><stop offset="100%" stopColor={accentB} /></linearGradient>
        </defs>
        <rect width={SIZE} height={SIZE} fill="#e7e3d7" />
        {/* camera body */}
        <rect x="46" y="86" width={SIZE - 92} height={SIZE - 172} rx="26" fill={body} />
        <rect x="46" y="86" width={SIZE - 92} height={SIZE - 172} rx="26" fill="none" stroke="#000" strokeOpacity="0.3" strokeWidth="2" />
        {/* grip ridges */}
        {Array.from({ length: 7 }, (_, i) => <rect key={i} x={70 + i * 9} y={110} width="4" height="40" rx="2" fill="#43474e" />)}
        {/* shutter + dial */}
        <circle cx={SIZE - 96} cy={128} r="20" fill="#c23b3b" stroke="#000" strokeOpacity="0.3" strokeWidth="2" />
        <circle cx={SIZE - 150} cy={126} r="16" fill="#5a5f68" />
        {/* the LCD screen */}
        <rect x="92" y="188" width={SIZE - 184} height={SIZE - 360} rx="8" fill="#111" />
        {photo ? (
          <>
            <clipPath id="vfClip"><rect x="100" y="196" width={SIZE - 200} height={SIZE - 376} rx="4" /></clipPath>
            <image href={photo} x="100" y="196" width={SIZE - 200} height={SIZE - 376} preserveAspectRatio="xMidYMid slice" clipPath="url(#vfClip)" />
          </>
        ) : (
          <rect x="100" y="196" width={SIZE - 200} height={SIZE - 376} rx="4" fill="url(#vfShot)" />
        )}
      </svg>

      <div className="absolute left-0 top-0 origin-top-left" style={{ width: SIZE, height: SIZE, transform: `scale(${scale})` }}>
        {/* LCD overlays */}
        <div className="vf-lcd" style={{ position: "absolute", left: 116, top: 208, fontSize: 30, color: "#fff", textShadow: "0 1px 3px #000", letterSpacing: "0.04em" }}>● REC</div>
        <div className="vf-lcd" style={{ position: "absolute", right: 116, top: 208, fontSize: 30, color: "#fff", textShadow: "0 1px 3px #000" }}>[▮▮▮▯]</div>
        {/* title on the LCD if no photo, else a caption bar */}
        {!photo ? (
          <div className="vf-sans" style={{ position: "absolute", left: 120, right: 120, top: 300, fontSize: 66, fontWeight: 700, color: "#fff", textTransform: "uppercase", lineHeight: 0.95, textShadow: "0 2px 12px rgba(0,0,0,0.4)" }}>{p.title}</div>
        ) : (
          <div className="vf-sans" style={{ position: "absolute", left: 116, right: 116, bottom: 214, fontSize: 40, fontWeight: 700, color: "#fff", textTransform: "uppercase", textShadow: "0 2px 10px #000" }}>{p.title}</div>
        )}
        {/* burned-in date stamp */}
        <div className="vf-lcd" style={{ position: "absolute", right: 120, bottom: 172, fontSize: 34, color: "#ff9a3c", textShadow: "0 1px 3px #000" }}>{stamp}</div>
        {/* caption strip under the camera */}
        <div className="vf-sans" style={{ position: "absolute", left: 46, right: 46, bottom: 20, display: "flex", justifyContent: "space-between", fontSize: 22, fontWeight: 500, color: "#2c2f36", textTransform: "uppercase", letterSpacing: "0.04em" }}>
          <span>{fmtTime(p.startsAt)} · {venue || "rsvp for addy"}</span>
          <span style={{ color: accent }}>tap to rsvp →</span>
        </div>
      </div>
    </div>
  );
}
