"use client";

import type { PosterProps } from "./Poster";
import { shortVenue } from "@/lib/poster-art";
import { PAPER_TINTS } from "@/lib/design-spec";
import { POSTER_SIZE as SIZE, fmtDate, fmtTime, spotsLine, usePosterScale } from "./poster-kit";

/** TICKET template — a retro paper admission stub: perforation, barcode,
 *  "admit one" stamp, condensed headline. Shows / gigs / dinners / launches.
 *  100% code-drawn. */

const FONT = `
@import url('https://fonts.googleapis.com/css2?family=Anton&family=IBM+Plex+Mono:wght@400;500;600&display=swap');
.tk-head{ font-family:'Anton', sans-serif; }
.tk-mono{ font-family:'IBM Plex Mono', monospace; }
`;

const INK = "#1c1c18";
const STUB_Y = 512; // perforation line

function headSize(title: string) {
  const n = title.length;
  if (n > 26) return 66;
  if (n > 18) return 82;
  if (n > 10) return 100;
  return 116;
}

export default function TicketPoster(p: PosterProps) {
  const { rootRef, scale } = usePosterScale();
  const accent = p.palette?.accent ?? "#2f4d3a";
  const paper = PAPER_TINTS[p.paperTint ?? "paper"].hex;
  const venue = shortVenue(p.address);
  const words = p.title.trim().split(/\s+/);
  const photo = (p.photos ?? [])[0];

  return (
    <div
      ref={rootRef}
      role="img"
      aria-label={`poster for ${p.title}`}
      className="relative w-full overflow-hidden"
      style={{ aspectRatio: "1 / 1" }}
    >
      <style>{FONT}</style>

      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <filter id="tkGrain">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
        </defs>
        <rect width={SIZE} height={SIZE} fill={paper} />
        {/* the bottom stub reads as a tinted counterfoil */}
        <rect x="0" y={STUB_Y} width={SIZE} height={SIZE - STUB_Y} fill={accent} opacity="0.1" />
        {/* perforation — dashed rule + two punched holes at the edges */}
        <line x1="18" y1={STUB_Y} x2={SIZE - 18} y2={STUB_Y} stroke={INK} strokeOpacity="0.35" strokeWidth="2" strokeDasharray="9 8" />
        <circle cx="0" cy={STUB_Y} r="22" fill="#141412" />
        <circle cx={SIZE} cy={STUB_Y} r="22" fill="#141412" />
        <rect width={SIZE} height={SIZE} filter="url(#tkGrain)" opacity="0.05" style={{ mixBlendMode: "multiply" }} />
      </svg>

      <div
        className="absolute left-0 top-0 origin-top-left"
        style={{ width: SIZE, height: SIZE, transform: `scale(${scale})`, color: INK }}
      >
        {/* top half */}
        <div style={{ position: "absolute", left: 0, top: 0, width: SIZE, height: STUB_Y, padding: "48px 52px", boxSizing: "border-box" }}>
          <div className="tk-mono" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 26 }}>
            <span style={{ fontSize: 18, letterSpacing: "0.18em", textTransform: "uppercase", color: accent, fontWeight: 600 }}>offline</span>
            <span style={{ fontSize: 18, color: "rgba(28,28,24,0.45)" }}>admit one</span>
          </div>

          {/* headline — condensed, second word hollow */}
          <div className="tk-head" style={{ fontSize: headSize(p.title), lineHeight: 0.9, letterSpacing: "0.01em", color: accent, textTransform: "uppercase" }}>
            {words.map((w, i) => (
              <span
                key={i}
                style={
                  i === words.length - 1 && words.length > 1
                    ? { color: "transparent", WebkitTextStroke: `2px ${accent}` }
                    : undefined
                }
              >
                {w}
                {i < words.length - 1 ? " " : ""}
              </span>
            ))}
          </div>

          {/* invite line */}
          <div
            className="tk-mono"
            style={{
              fontSize: 19,
              lineHeight: 1.5,
              borderTop: "1px solid rgba(28,28,24,0.18)",
              borderBottom: "1px solid rgba(28,28,24,0.18)",
              padding: "16px 0",
              margin: "22px 0 20px",
            }}
          >
            {p.finePrint ?? "you're on the list ✶ pull up."}
          </div>

          {/* fields + optional photo */}
          <div style={{ display: "flex", gap: 20 }}>
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 14 }}>
              {[
                ["when", `${fmtDate(p.startsAt)} · ${fmtTime(p.startsAt)}`],
                ["where", venue || "on the ticket when you rsvp"],
                // spots live in the stub below — only add a third row for byob
                ...(p.byob ? [["bring", "byob"] as const] : []),
              ].map(([label, value]) => (
                <div key={label}>
                  <span className="tk-mono" style={{ display: "inline-block", background: accent, color: paper, fontSize: 13, letterSpacing: "0.1em", textTransform: "uppercase", padding: "3px 9px", marginBottom: 7 }}>
                    {label}
                  </span>
                  <div className="tk-mono" style={{ fontSize: 20, fontWeight: 500 }}>{value}</div>
                </div>
              ))}
            </div>
            {photo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photo}
                alt=""
                style={{ width: 150, height: 150, objectFit: "cover", border: `3px solid ${INK}`, transform: "rotate(2deg)", alignSelf: "flex-start" }}
              />
            )}
          </div>

          {/* stamp */}
          <div
            className="tk-mono"
            style={{
              position: "absolute",
              top: 300,
              right: 48,
              width: 104,
              height: 104,
              border: `3px solid #b3402e`,
              borderRadius: "50%",
              color: "#b3402e",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              fontSize: 15,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              lineHeight: 1.15,
              transform: "rotate(-16deg)",
              opacity: 0.85,
            }}
          >
            offline
            <br />
            ✶ ep
          </div>
        </div>

        {/* bottom stub */}
        <div style={{ position: "absolute", left: 0, top: STUB_Y, width: SIZE, height: SIZE - STUB_Y, padding: "40px 52px", boxSizing: "border-box" }}>
          <div className="tk-mono" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 19, marginBottom: 24 }}>
            <span>RSVP → offline</span>
            <span style={{ fontWeight: 600, color: accent }}>{spotsLine(p.spotsLeft, p.capacity, p.startsAt)}</span>
          </div>
          <div
            style={{
              height: 60,
              background: `repeating-linear-gradient(90deg, ${INK} 0px, ${INK} 3px, transparent 3px, transparent 7px)`,
              opacity: 0.85,
            }}
          />
          <div className="tk-mono" style={{ marginTop: 12, fontSize: 15, letterSpacing: "0.3em", color: "rgba(28,28,24,0.5)" }}>
            OFFLINE · {fmtDate(p.startsAt).toUpperCase()}
          </div>
        </div>
      </div>
    </div>
  );
}
