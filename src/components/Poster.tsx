import { packFor } from "@/lib/stylepacks";

/** The generative poster — the page IS the poster IS the invite.
 *  Pure SVG composed from the event's words: deterministic, instant,
 *  server-rendered. Three style packs, 2–3 inks + grain, type as hero. */

interface PosterProps {
  title: string;
  startsAt: Date;
  stylePack: string;
  vibe: string;
  finePrint: string;
  spotsLeft: number;
  capacity: number;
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
  const vibeWords = p.vibe
    ? p.vibe.split(",").map((w) => w.trim()).filter(Boolean)
    : [];

  return (
    <svg
      viewBox="0 0 720 960"
      className="h-auto w-full"
      role="img"
      aria-label={`poster for ${p.title}`}
    >
      <defs>
        <filter id="posterGrain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
      </defs>

      <rect width="720" height="960" fill={pack.paper} />

      {/* pack-specific art, behind the type */}
      {pack.id === "riso" && (
        <g style={{ mixBlendMode: "multiply" }}>
          <circle cx="180" cy="700" r="260" fill={pack.inkA} opacity="0.8" />
          <circle cx="480" cy="780" r="220" fill={pack.inkB} opacity="0.7" />
          <rect x="40" y="40" width="640" height="880" fill="none" stroke={pack.inkA} strokeWidth="3" />
        </g>
      )}
      {pack.id === "gigflyer" && (
        <g>
          <rect x="0" y="620" width="720" height="26" fill={pack.inkA} />
          <rect x="0" y="670" width="720" height="14" fill={pack.inkB} />
          <rect x="0" y="708" width="720" height="6" fill={pack.inkA} />
          <polygon
            points="600,120 622,180 684,180 634,218 652,280 600,244 548,280 566,218 516,180 578,180"
            fill={pack.inkB}
          />
        </g>
      )}
      {pack.id === "program70s" && (
        <g>
          {[300, 250, 200, 150, 100].map((r, i) => (
            <path
              key={r}
              d={`M ${360 - r} 960 A ${r} ${r} 0 0 1 ${360 + r} 960`}
              fill="none"
              stroke={i % 2 ? pack.inkA : pack.inkB}
              strokeWidth="28"
            />
          ))}
          <circle cx="560" cy="180" r="70" fill={pack.inkA} />
        </g>
      )}

      {/* type as hero — wrapped lowercase title */}
      <foreignObject x="48" y="80" width="624" height="440">
        <div
          style={{
            fontFamily: "var(--font-sans)",
            fontWeight: 800,
            fontSize: p.title.length > 20 ? 72 : 92,
            lineHeight: 1.02,
            letterSpacing: "-0.03em",
            color: pack.text,
            textTransform: "lowercase",
            wordBreak: "break-word",
          }}
        >
          {p.title}
        </div>
      </foreignObject>

      {/* date + time + live spot counter, mono */}
      <foreignObject x="48" y="500" width="624" height="120">
        <div
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: 24,
            color: pack.text,
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          <span>
            {fmtDate(p.startsAt)} · {fmtTime(p.startsAt)}
          </span>
          <span style={{ color: pack.inkA === pack.text ? pack.inkB : pack.inkA }}>
            {p.spotsLeft > 0
              ? `${String(p.spotsLeft).padStart(2, "0")}/${p.capacity} spots left`
              : "spots gone. manifest harder."}
          </span>
        </div>
      </foreignObject>

      {vibeWords.length > 0 && (
        <foreignObject x="48" y="840" width="624" height="40">
          <div
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: 15,
              letterSpacing: "0.14em",
              color: pack.text,
              opacity: 0.75,
              whiteSpace: "nowrap",
              overflow: "hidden",
            }}
          >
            {vibeWords.join(" · ")} · {vibeWords.join(" · ")}
          </div>
        </foreignObject>
      )}

      {/* the one dry joke, italic serif */}
      <foreignObject x="48" y="884" width="624" height="60">
        <div
          style={{
            fontFamily: "var(--font-quote)",
            fontStyle: "italic",
            fontSize: 17,
            color: pack.text,
            opacity: 0.85,
          }}
        >
          {p.finePrint}
        </div>
      </foreignObject>

      <rect
        width="720"
        height="960"
        filter="url(#posterGrain)"
        opacity="0.12"
        style={{ mixBlendMode: "multiply" }}
      />
    </svg>
  );
}
