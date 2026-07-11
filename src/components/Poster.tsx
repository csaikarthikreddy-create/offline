import Logo from "@/components/Logo";
import PosterMotifLayer from "@/components/PosterMotifs";
import { posterMotifs, shortVenue } from "@/lib/poster-art";
import { packFor } from "@/lib/stylepacks";

/** Host-facing invite poster — square flyer, event info only. */

interface PosterProps {
  title: string;
  startsAt: Date;
  stylePack: string;
  vibe: string;
  address?: string;
  spotsLeft: number;
  capacity: number;
  byob?: boolean;
  finePrint?: string;
  url?: string;
}

const fmtDate = (d: Date) =>
  d
    .toLocaleDateString("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
    })
    .toLowerCase();

const fmtTime = (d: Date) =>
  d
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    .toLowerCase()
    .replace(" ", "");

export default function Poster(p: PosterProps) {
  const pack = packFor(p.stylePack);
  const motifs = posterMotifs(p.title, p.vibe, p.address);
  const venue = shortVenue(p.address);
  const city = motifs.place?.label;
  const vibeWords = p.vibe
    ? p.vibe.split(",").map((w) => w.trim()).filter(Boolean).slice(0, 3)
    : [];
  const titleSize = p.title.length > 28 ? 48 : p.title.length > 18 ? 58 : 72;
  const pad = 18;
  const innerW = 720 - pad * 2;
  const accent = pack.inkA === pack.text ? pack.inkB : pack.inkA;
  const dark = pack.paper.toLowerCase() === "#0a0a0a";
  const pinkField = pack.paper.toLowerCase() === "#ff2d92";
  const locationLine = [venue, venue && city && venue !== city ? city : !venue ? city : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <svg
      viewBox="0 0 720 720"
      className="aspect-square h-auto w-full"
      role="img"
      aria-label={`poster for ${p.title}`}
    >
      <defs>
        <filter id="posterGrainFine" x="0%" y="0%" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves="3"
            stitchTiles="stitch"
            result="noise"
          />
          <feColorMatrix type="saturate" values="0" in="noise" />
        </filter>
        <filter id="posterGrainCoarse" x="0%" y="0%" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.38"
            numOctaves="2"
            stitchTiles="stitch"
            result="noise"
          />
          <feColorMatrix type="saturate" values="0" in="noise" />
        </filter>
        <radialGradient id="pinkGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.45" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </radialGradient>
        {pinkField ? (
          <linearGradient id="posterBase" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FF2D92" />
            <stop offset="55%" stopColor="#FF4DA5" />
            <stop offset="100%" stopColor="#D91578" />
          </linearGradient>
        ) : (
          <linearGradient id="posterBase" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0A0A0A" />
            <stop offset="45%" stopColor="#140810" />
            <stop offset="100%" stopColor="#0A0A0A" />
          </linearGradient>
        )}
        <radialGradient id="posterBloomA" cx="18%" cy="88%" r="58%">
          <stop offset="0%" stopColor="#FF2D92" stopOpacity={pinkField ? "0.28" : "0.42"} />
          <stop offset="100%" stopColor="#FF2D92" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="posterBloomB" cx="88%" cy="12%" r="48%">
          <stop offset="0%" stopColor="#FF6BB5" stopOpacity={pinkField ? "0.22" : "0.32"} />
          <stop offset="100%" stopColor="#FF6BB5" stopOpacity="0" />
        </radialGradient>
        {!pinkField && (
          <radialGradient id="posterBloomC" cx="50%" cy="42%" r="38%">
            <stop offset="0%" stopColor="#FF2D92" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#FF2D92" stopOpacity="0" />
          </radialGradient>
        )}
      </defs>

      <rect width="720" height="720" fill="url(#posterBase)" />
      <rect width="720" height="720" fill="url(#posterBloomA)" />
      <rect width="720" height="720" fill="url(#posterBloomB)" />
      {!pinkField && <rect width="720" height="720" fill="url(#posterBloomC)" />}

      <ellipse cx="100" cy="580" rx="200" ry="140" fill="url(#pinkGlow)" opacity="0.85" />
      <ellipse cx="620" cy="120" rx="160" ry="110" fill="url(#pinkGlow)" opacity="0.55" />

      <rect
        x="10"
        y="10"
        width="700"
        height="700"
        fill="none"
        stroke={accent}
        strokeWidth="2"
        opacity="0.55"
        rx="4"
      />

      <foreignObject x={pad} y={pad} width={innerW} height="40">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          {city ? (
            <span
              style={{
                fontFamily: "var(--font-marker)",
                fontSize: 22,
                color: pack.text,
                background: accent,
                padding: "3px 12px",
                borderRadius: 999,
                transform: "rotate(-1deg)",
                display: "inline-block",
              }}
            >
              ✦ {city}
            </span>
          ) : (
            <span />
          )}
          <div style={{ color: pack.text, lineHeight: 1 }}>
            <Logo size="poster" />
          </div>
        </div>
      </foreignObject>

      <foreignObject x={pad} y="62" width={innerW} height="158">
        <div
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 800,
            fontSize: titleSize,
            lineHeight: 0.98,
            letterSpacing: "-0.03em",
            textTransform: "lowercase",
            wordBreak: "break-word",
            color: pack.text,
            maxHeight: 158,
            overflow: "hidden",
          }}
        >
          {p.title}
        </div>
      </foreignObject>

      <PosterMotifLayer
        themes={motifs.themes}
        place={motifs.place}
        accent={accent}
        ink={pack.text}
        seed={p.title}
        cx={360}
        cy={310}
        scale={1.22}
      />

      <foreignObject x={pad} y="388" width={innerW} height="88">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            width: "100%",
          }}
        >
          <span
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: 16,
              padding: "7px 14px",
              border: `2px solid ${pack.text}`,
              color: pack.text,
              borderRadius: 6,
              transform: "rotate(-0.8deg)",
              display: "inline-block",
            }}
          >
            {fmtDate(p.startsAt)}
          </span>
          <span
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: 16,
              padding: "7px 14px",
              background: pack.text,
              color: pack.paper,
              borderRadius: 6,
              transform: "rotate(0.6deg)",
              display: "inline-block",
            }}
          >
            {fmtTime(p.startsAt)}
          </span>
          {p.byob && (
            <span
              style={{
                fontFamily: "var(--font-marker)",
                fontSize: 20,
                padding: "4px 12px",
                border: `2px dashed ${accent}`,
                color: pack.text,
                borderRadius: 6,
                transform: "rotate(1.2deg)",
                display: "inline-block",
              }}
            >
              byob
            </span>
          )}
        </div>
      </foreignObject>

      {vibeWords.length > 0 && (
        <foreignObject x={pad} y="492" width={innerW} height="48">
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
              gap: 8,
              overflow: "hidden",
              maxHeight: 48,
            }}
          >
            {vibeWords.map((word, i) => (
              <span
                key={word}
                style={{
                  fontFamily: "var(--font-marker)",
                  fontSize: 24,
                  color: pack.text,
                  opacity: 0.85,
                  transform: `rotate(${(i % 2 ? 1 : -1) * 1.5}deg)`,
                  display: "inline-block",
                }}
              >
                {word}
              </span>
            ))}
          </div>
        </foreignObject>
      )}

      <line
        x1={pad}
        y1="556"
        x2={720 - pad}
        y2="556"
        stroke={accent}
        strokeWidth="1.5"
        opacity="0.35"
      />

      <foreignObject x={pad} y="568" width={innerW} height="52">
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            gap: 16,
            width: "100%",
          }}
        >
          <span
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: 14,
              letterSpacing: "0.12em",
              color: pack.text,
              opacity: 0.65,
              textTransform: "lowercase",
              flexShrink: 0,
            }}
          >
            {p.spotsLeft > 0 ? `${p.spotsLeft} spots left` : "sold out"}
          </span>
          {locationLine ? (
            <span
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: 15,
                letterSpacing: "0.08em",
                color: pack.text,
                opacity: 0.8,
                textTransform: "lowercase",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                textAlign: "right",
                minWidth: 0,
                flex: 1,
              }}
            >
              {locationLine}
            </span>
          ) : (
            <span />
          )}
        </div>
      </foreignObject>

      <rect
        width="720"
        height="720"
        filter="url(#posterGrainCoarse)"
        opacity={dark ? 0.12 : 0.08}
        style={{ mixBlendMode: dark ? "soft-light" : "multiply" }}
      />
      <rect
        width="720"
        height="720"
        filter="url(#posterGrainFine)"
        opacity={dark ? 0.18 : 0.12}
        style={{ mixBlendMode: dark ? "overlay" : "multiply" }}
      />
    </svg>
  );
}
