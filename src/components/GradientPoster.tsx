"use client";

import type { PosterProps } from "./Poster";
import { shortVenue } from "@/lib/poster-art";
import { POSTER_SIZE as SIZE, fmtDate, fmtTime, spotsLine, usePosterScale } from "./poster-kit";

/** GRADIENT template — a dreamy dark sheet with blurred colour blobs, clean
 *  modern type, and a grain wash. Nightlife / rave / surprise-party energy.
 *  100% code-drawn: no image gen, no llm, instant. */

const FONT = `
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;700&family=JetBrains+Mono:wght@400;500&display=swap');
.gp-display{ font-family:'Space Grotesk', sans-serif; }
.gp-mono{ font-family:'JetBrains Mono', monospace; }
`;

function headSize(title: string) {
  const n = title.length;
  if (n > 30) return 72;
  if (n > 20) return 92;
  if (n > 12) return 112;
  return 128;
}

export default function GradientPoster(p: PosterProps) {
  const { rootRef, scale } = usePosterScale();
  const accent = p.palette?.accent ?? "#FF3D81";
  const accentB = p.palette?.accentB ?? "#FFB347";
  const cream = "#F7F3EC";
  const dim = "rgba(247,243,236,0.62)";
  const venue = shortVenue(p.address);
  const photos = (p.photos ?? []).slice(0, 2);

  return (
    <div
      ref={rootRef}
      role="img"
      aria-label={`poster for ${p.title}`}
      className="relative w-full overflow-hidden"
      style={{ aspectRatio: "1 / 1" }}
    >
      <style>{FONT}</style>

      {/* the blob field — big soft radial glows, no CSS blur so it rips to
          PNG cleanly everywhere */}
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <radialGradient id="gpA" cx="18%" cy="14%" r="55%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.95" />
            <stop offset="60%" stopColor={accent} stopOpacity="0.25" />
            <stop offset="100%" stopColor={accent} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="gpB" cx="86%" cy="90%" r="55%">
            <stop offset="0%" stopColor={accentB} stopOpacity="0.9" />
            <stop offset="60%" stopColor={accentB} stopOpacity="0.22" />
            <stop offset="100%" stopColor={accentB} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="gpC" cx="92%" cy="28%" r="42%">
            <stop offset="0%" stopColor="#7B3DE0" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#7B3DE0" stopOpacity="0" />
          </radialGradient>
          <filter id="gpGrain">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
        </defs>
        <rect width={SIZE} height={SIZE} fill="#150c2e" />
        <rect width={SIZE} height={SIZE} fill="url(#gpA)" />
        <rect width={SIZE} height={SIZE} fill="url(#gpB)" />
        <rect width={SIZE} height={SIZE} fill="url(#gpC)" />
        <rect width={SIZE} height={SIZE} filter="url(#gpGrain)" opacity="0.14" style={{ mixBlendMode: "overlay" }} />
      </svg>

      {/* scaled 720 content layer */}
      <div
        className="absolute left-0 top-0 origin-top-left"
        style={{ width: SIZE, height: SIZE, transform: `scale(${scale})` }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            padding: "62px 56px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            color: cream,
          }}
        >
          {/* top */}
          <div>
            <div className="gp-mono" style={{ fontSize: 20, letterSpacing: "0.16em", textTransform: "uppercase", color: dim, marginBottom: 20 }}>
              ✶ offline
            </div>
            <div
              className="gp-display"
              style={{
                fontWeight: 700,
                fontSize: headSize(p.title),
                lineHeight: 0.98,
                letterSpacing: "-0.02em",
                textTransform: "uppercase",
                textShadow: `0 2px 40px ${accent}55`,
              }}
            >
              {p.title}
            </div>
            {p.finePrint && (
              <div className="gp-display" style={{ marginTop: 22, fontSize: 26, lineHeight: 1.4, color: dim, maxWidth: "80%" }}>
                {p.finePrint}
              </div>
            )}
          </div>

          {/* optional pics — floating framed shots */}
          {photos.length > 0 && (
            <div style={{ display: "flex", gap: 16, margin: "8px 0" }}>
              {photos.map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={i}
                  src={src}
                  alt=""
                  style={{
                    width: 150,
                    height: 150,
                    objectFit: "cover",
                    borderRadius: 18,
                    transform: `rotate(${i % 2 ? 3 : -3}deg)`,
                    border: "3px solid rgba(247,243,236,0.85)",
                    boxShadow: "0 16px 40px rgba(0,0,0,0.4)",
                  }}
                />
              ))}
            </div>
          )}

          {/* bottom */}
          <div>
            <div className="gp-mono" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", fontSize: 22, marginBottom: 22 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span style={{ fontSize: 15, letterSpacing: "0.14em", textTransform: "uppercase", color: dim }}>when</span>
                <span style={{ fontWeight: 500 }}>{fmtDate(p.startsAt).toUpperCase()} · {fmtTime(p.startsAt).toUpperCase()}</span>
              </div>
              {venue && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6, textAlign: "right", maxWidth: "55%" }}>
                  <span style={{ fontSize: 15, letterSpacing: "0.14em", textTransform: "uppercase", color: dim }}>where</span>
                  <span style={{ fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{venue}</span>
                </div>
              )}
            </div>
            <span
              className="gp-mono"
              style={{
                display: "inline-block",
                fontSize: 18,
                padding: "12px 22px",
                border: `1.5px solid ${accent}`,
                borderRadius: 999,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: cream,
                boxShadow: `0 0 24px ${accent}55`,
              }}
            >
              {spotsLine(p.spotsLeft, p.capacity, p.startsAt)} · tap to rsvp →
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
