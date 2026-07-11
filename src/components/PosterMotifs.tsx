import type { PlaceId, ThemeId } from "@/lib/poster-art";
import { motifPhase } from "@/lib/poster-art";

type MotifProps = {
  accent: string;
  ink: string;
  delay: number;
};

function delayAttr(d: number) {
  return d > 0 ? `${d.toFixed(2)}s` : undefined;
}

/** City doodles — cute, minimal, animated */
function PlaceMotif({ id, accent, ink, delay }: { id: PlaceId } & MotifProps) {
  switch (id) {
    case "pittsburgh":
      return (
        <g opacity="0.92">
          <path
            d="M -120 42 Q -60 -28 0 42 Q 60 -28 120 42"
            fill="none"
            stroke={accent}
            strokeWidth="5"
            strokeLinecap="round"
          />
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              d={`M ${-90 + i * 90} 52 Q ${-60 + i * 90} 72 ${-30 + i * 90} 52`}
              fill="none"
              stroke={ink}
              strokeWidth="2"
              opacity="0.35"
            >
              <animate
                attributeName="d"
                dur="3.2s"
                repeatCount="indefinite"
                begin={delayAttr(delay + i * 0.4)}
                values={`M ${-90 + i * 90} 52 Q ${-60 + i * 90} 68 ${-30 + i * 90} 52;M ${-90 + i * 90} 52 Q ${-60 + i * 90} 76 ${-30 + i * 90} 52;M ${-90 + i * 90} 52 Q ${-60 + i * 90} 68 ${-30 + i * 90} 52`}
              />
            </path>
          ))}
        </g>
      );
    case "nyc":
      return (
        <g>
          {[-72, -36, 0, 36, 72].map((x, i) => (
            <rect
              key={x}
              x={x - 14}
              y={12 - (i % 3) * 18}
              width="28"
              height={48 + (i % 2) * 22}
              fill={i % 2 ? accent : ink}
              opacity={0.55 + (i % 3) * 0.12}
              rx="2"
            >
              <animateTransform
                attributeName="transform"
                type="translate"
                dur="4s"
                repeatCount="indefinite"
                begin={delayAttr(delay + i * 0.25)}
                values={`0,0; 0,${-4 + (i % 2) * 2}; 0,0`}
              />
            </rect>
          ))}
        </g>
      );
    case "la":
      return (
        <g>
          <rect x="-4" y="-8" width="8" height="72" fill={ink} opacity="0.7" rx="2" />
          <path
            d="M 0 -28 C 38 -8 42 18 0 36 C -42 18 -38 -8 0 -28"
            fill={accent}
            opacity="0.85"
          >
            <animateTransform
              attributeName="transform"
              type="rotate"
              dur="5s"
              repeatCount="indefinite"
              begin={delayAttr(delay)}
              values="-3 0 0; 3 0 0; -3 0 0"
            />
          </path>
        </g>
      );
    case "chicago":
      return (
        <g>
          <ellipse cx="0" cy="28" rx="52" ry="28" fill="none" stroke={accent} strokeWidth="4" />
          <rect x="-8" y="-52" width="16" height="72" fill={ink} opacity="0.65" />
          <rect x="-28" y="-36" width="12" height="56" fill={accent} opacity="0.5" />
          <rect x="16" y="-44" width="12" height="64" fill={accent} opacity="0.5" />
        </g>
      );
    case "sf":
      return (
        <g>
          <path
            d="M -100 38 L -100 8 L 100 8 L 100 38"
            fill="none"
            stroke={accent}
            strokeWidth="4"
          />
          <path d="M -80 8 L -80 -18 M 80 8 L 80 -18" stroke={accent} strokeWidth="3" />
          <ellipse cx="0" cy="52" rx="110" ry="18" fill={ink} opacity="0.12" />
        </g>
      );
    default:
      return (
        <g>
          <circle cx="0" cy="8" r="28" fill={accent} opacity="0.2">
            <animate attributeName="r" dur="2.8s" repeatCount="indefinite" values="24;32;24" />
          </circle>
          <path
            d="M 0 -36 L 14 8 L 0 24 L -14 8 Z"
            fill={accent}
            opacity="0.9"
          >
            <animateTransform
              attributeName="transform"
              type="translate"
              dur="3.5s"
              repeatCount="indefinite"
              begin={delayAttr(delay)}
              values="0,0; 0,-6; 0,0"
            />
          </path>
          <circle cx="0" cy="8" r="6" fill={ink} />
        </g>
      );
  }
}

/** Theme doodles inferred from the event name + vibe */
function ThemeMotif({ id, accent, ink, delay }: { id: ThemeId } & MotifProps) {
  switch (id) {
    case "rooftop":
      return (
        <g transform="translate(140 -20)">
          <rect x="-90" y="20" width="36" height="52" fill={ink} opacity="0.5" rx="2" />
          <rect x="-40" y="4" width="32" height="68" fill={accent} opacity="0.45" rx="2" />
          <rect x="8" y="28" width="40" height="44" fill={ink} opacity="0.55" rx="2" />
          <circle cx="60" cy="-24" r="22" fill={accent} opacity="0.85">
            <animate attributeName="opacity" dur="2.4s" repeatCount="indefinite" values="0.65;1;0.65" />
          </circle>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, i) => (
            <line
              key={deg}
              x1="60"
              y1="-24"
              x2={60 + Math.cos((deg * Math.PI) / 180) * 36}
              y2={-24 + Math.sin((deg * Math.PI) / 180) * 36}
              stroke={accent}
              strokeWidth="2"
              opacity="0.5"
            >
              <animate
                attributeName="opacity"
                dur="2s"
                repeatCount="indefinite"
                begin={delayAttr(delay + i * 0.15)}
                values="0.2;0.7;0.2"
              />
            </line>
          ))}
        </g>
      );
    case "sunset":
      return (
        <g transform="translate(-130 10)">
          <rect x="-80" y="32" width="160" height="4" fill={ink} opacity="0.25" />
          <path d="M -48 32 A 48 48 0 0 1 48 32" fill={accent} opacity="0.9">
            <animateTransform
              attributeName="transform"
              type="translate"
              dur="4s"
              repeatCount="indefinite"
              values="0,0; 0,4; 0,0"
            />
          </path>
          {[-56, -28, 0, 28, 56].map((x, i) => (
            <line
              key={x}
              x1={x}
              y1="32"
              x2={x}
              y2={-8 - (i % 2) * 12}
              stroke={accent}
              strokeWidth="2"
              opacity="0.35"
            />
          ))}
        </g>
      );
    case "network":
      return (
        <g>
          {[
            [-80, -10],
            [0, -28],
            [80, -10],
            [-40, 28],
            [40, 28],
          ].map(([x, y], i) => (
            <g key={i}>
              {i > 0 && (
                <line
                  x1={[-80, 0, 80, -40, 40][0]}
                  y1={[-10, -28, -10, 28, 28][0]}
                  x2={x}
                  y2={y}
                  stroke={accent}
                  strokeWidth="1.5"
                  opacity="0.35"
                />
              )}
              <circle cx={x} cy={y} r="10" fill={accent} opacity="0.85">
                <animate
                  attributeName="r"
                  dur="2.2s"
                  repeatCount="indefinite"
                  begin={delayAttr(delay + i * 0.35)}
                  values="8;12;8"
                />
              </circle>
            </g>
          ))}
          <line x1="-80" y1="-10" x2="0" y2="-28" stroke={accent} strokeWidth="1.5" opacity="0.35" />
          <line x1="0" y1="-28" x2="80" y2="-10" stroke={accent} strokeWidth="1.5" opacity="0.35" />
          <line x1="-80" y1="-10" x2="-40" y2="28" stroke={accent} strokeWidth="1.5" opacity="0.35" />
          <line x1="80" y1="-10" x2="40" y2="28" stroke={accent} strokeWidth="1.5" opacity="0.35" />
          <line x1="-40" y1="28" x2="40" y2="28" stroke={accent} strokeWidth="1.5" opacity="0.35" />
        </g>
      );
    case "music":
      return (
        <g transform="translate(120 0)">
          <circle cx="0" cy="8" r="38" fill={ink} opacity="0.85" />
          <circle cx="0" cy="8" r="14" fill={accent} />
          <circle cx="0" cy="8" r="4" fill={ink} />
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              dur="8s"
              repeatCount="indefinite"
              from="0 0 8"
              to="360 0 8"
            />
            <line x1="0" y1="8" x2="0" y2="-28" stroke={accent} strokeWidth="3" />
          </g>
        </g>
      );
    case "game":
      return (
        <g transform="translate(-120 0)">
          <rect x="-22" y="-22" width="44" height="44" fill={accent} rx="8" transform="rotate(12)" opacity="0.9">
            <animateTransform
              attributeName="transform"
              type="rotate"
              dur="6s"
              repeatCount="indefinite"
              values="12;18;12"
            />
          </rect>
          <text x="-6" y="8" fill={ink} fontSize="22" fontFamily="var(--font-display)" fontWeight="800">
            ?
          </text>
        </g>
      );
    case "party":
      return (
        <g>
          {Array.from({ length: 10 }, (_, i) => {
            const a = (i / 10) * Math.PI * 2;
            const r = 48 + (i % 3) * 12;
            return (
              <circle
                key={i}
                cx={Math.cos(a) * r}
                cy={Math.sin(a) * r * 0.5}
                r={4 + (i % 3)}
                fill={i % 2 ? accent : ink}
                opacity="0.7"
              >
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  dur={`${2.5 + (i % 4) * 0.4}s`}
                  repeatCount="indefinite"
                  values="0,0; 0,-10; 0,0"
                />
              </circle>
            );
          })}
        </g>
      );
    case "food":
      return (
        <g transform="translate(-110 8)">
          <ellipse cx="0" cy="16" rx="36" ry="14" fill="none" stroke={accent} strokeWidth="3" />
          <line x1="-28" y1="0" x2="28" y2="0" stroke={ink} strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case "film":
      return (
        <g transform="translate(110 0)">
          <rect x="-32" y="-24" width="64" height="48" fill={ink} rx="4" opacity="0.8" />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x="-28" y={-20 + i * 12} width="12" height="8" fill={accent} opacity="0.7" />
          ))}
        </g>
      );
    case "pool":
      return (
        <g transform="translate(0 20)">
          <path
            d="M -100 0 Q -50 -14 0 0 T 100 0"
            fill="none"
            stroke={accent}
            strokeWidth="3"
          >
            <animate
              attributeName="d"
              dur="3s"
              repeatCount="indefinite"
              values="M -100 0 Q -50 -14 0 0 T 100 0;M -100 0 Q -50 10 0 0 T 100 0;M -100 0 Q -50 -14 0 0 T 100 0"
            />
          </path>
          <path
            d="M -100 16 Q -50 2 0 16 T 100 16"
            fill="none"
            stroke={ink}
            strokeWidth="2"
            opacity="0.35"
          />
        </g>
      );
    default:
      return (
        <g>
          {[
            [-60, -16, 18],
            [50, -24, 14],
            [0, 20, 22],
          ].map(([x, y, s], i) => (
            <text
              key={i}
              x={x}
              y={y}
              fill={accent}
              fontSize={s}
              fontFamily="var(--font-display)"
              fontWeight="800"
              opacity="0.75"
            >
              ✶
              <animateTransform
                attributeName="transform"
                type="translate"
                dur={`${3 + i}s`}
                repeatCount="indefinite"
                begin={delayAttr(delay + i * 0.5)}
                values="0,0; 0,-8; 0,0"
              />
            </text>
          ))}
        </g>
      );
  }
}

export default function PosterMotifLayer({
  themes,
  place,
  accent,
  ink,
  seed,
  cx,
  cy,
  scale = 1,
  spread = false,
}: {
  themes: ThemeId[];
  place: { id: PlaceId; label: string } | null;
  accent: string;
  ink: string;
  seed: string;
  cx?: number;
  cy?: number;
  scale?: number;
  spread?: boolean;
}) {
  const primary = themes[0] ?? "default";
  const secondary = themes[1];
  const d0 = motifPhase(seed, 0) * 2;
  const d1 = motifPhase(seed, 1) * 2;

  if (spread) {
    return (
      <g aria-hidden>
        {place && place.id !== "generic" && (
          <g transform="translate(88 468) scale(1.08)">
            <PlaceMotif id={place.id} accent={accent} ink={ink} delay={d0} />
          </g>
        )}
        <g transform="translate(628 128) scale(1.18)">
          <ThemeMotif id={primary} accent={accent} ink={ink} delay={d0} />
        </g>
        {secondary && secondary !== primary && (
          <g transform="translate(72 268) scale(1.02)" opacity="0.62">
            <ThemeMotif id={secondary} accent={accent} ink={ink} delay={d1} />
          </g>
        )}
      </g>
    );
  }

  return (
    <g transform={`translate(${cx ?? 360} ${cy ?? 310}) scale(${scale})`}>
      {place && place.id !== "generic" && (
        <g transform="translate(-210 -8)">
          <PlaceMotif id={place.id} accent={accent} ink={ink} delay={d0} />
        </g>
      )}
      <g transform="translate(0 12)">
        <ThemeMotif id={primary} accent={accent} ink={ink} delay={d0} />
      </g>
      {secondary && secondary !== primary && (
        <g transform="translate(210 4)" opacity="0.6">
          <ThemeMotif id={secondary} accent={accent} ink={ink} delay={d1} />
        </g>
      )}
    </g>
  );
}
