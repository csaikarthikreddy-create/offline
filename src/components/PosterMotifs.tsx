import type { PlaceId, ThemeId } from "@/lib/poster-art";
import { motifPhase } from "@/lib/poster-art";
import type { JSX } from "react";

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
      // the yellow bridge, emoji-cute: chunky arch, dangly hangers, bobbing river
      return (
        <g>
          <path d="M -84 22 L 84 22" stroke={accent} strokeWidth="7" strokeLinecap="round" />
          <path
            d="M -84 22 Q -42 -34 0 -34 Q 42 -34 84 22"
            fill="none"
            stroke={accent}
            strokeWidth="6"
            strokeLinecap="round"
          />
          {[-56, -28, 0, 28, 56].map((x) => (
            <line
              key={x}
              x1={x}
              y1={x === 0 ? -34 : x === -28 || x === 28 ? -28 : -10}
              x2={x}
              y2="22"
              stroke={accent}
              strokeWidth="3"
              opacity="0.8"
            />
          ))}
          <circle cx="-84" cy="22" r="6" fill={ink} />
          <circle cx="84" cy="22" r="6" fill={ink} />
          {[0, 1].map((i) => (
            <path
              key={i}
              d={`M ${-70 + i * 60} 38 Q ${-50 + i * 60} 30 ${-30 + i * 60} 38 T ${10 + i * 60} 38`}
              fill="none"
              stroke={ink}
              strokeWidth="3"
              strokeLinecap="round"
              opacity="0.3"
            >
              <animateTransform
                attributeName="transform"
                type="translate"
                dur="3.4s"
                repeatCount="indefinite"
                begin={delayAttr(delay + i * 0.5)}
                values="0,0; 8,0; 0,0"
              />
            </path>
          ))}
        </g>
      );
    case "nyc":
      // yellow cab bouncing past a mini skyline — emoji-cute
      return (
        <g>
          {[-58, -30, 44].map((x, i) => (
            <rect
              key={x}
              x={x}
              y={-38 + i * 6}
              width={i === 1 ? 26 : 20}
              height={46 - i * 6}
              fill={ink}
              opacity={0.28 + i * 0.08}
              rx="3"
            />
          ))}
          <rect x="-30" y="-44" width="6" height="10" fill={ink} opacity="0.36" rx="2" />
          <g>
            <path
              d="M -34 18 Q -34 4 -22 2 L -14 -8 Q -12 -10 -8 -10 L 12 -10 Q 16 -10 18 -8 L 26 2 Q 36 4 36 14 L 36 18 Q 36 22 32 22 L -30 22 Q -34 22 -34 18"
              fill={accent}
              stroke={ink}
              strokeWidth="2.5"
            />
            <rect x="-6" y="-18" width="14" height="8" fill={ink} rx="2" />
            <rect x="-10" y="-6" width="12" height="8" fill="#FAFAFA" opacity="0.85" rx="2" />
            <rect x="6" y="-6" width="10" height="8" fill="#FAFAFA" opacity="0.85" rx="2" />
            {[-18, 18].map((x) => (
              <g key={x}>
                <circle cx={x} cy="22" r="7" fill={ink} />
                <circle cx={x} cy="22" r="3" fill="#FAFAFA" opacity="0.9" />
              </g>
            ))}
            <animateTransform
              attributeName="transform"
              type="translate"
              dur="0.9s"
              repeatCount="indefinite"
              begin={delayAttr(delay)}
              values="0,0; 0,-2.5; 0,0"
            />
          </g>
        </g>
      );
    case "delhi":
      // india gate with party bunting swinging off the top
      return (
        <g>
          <path
            d="M -30 34 L -30 -18 Q -30 -30 -18 -34 L 18 -34 Q 30 -30 30 -18 L 30 34 L 16 34 L 16 -2 Q 16 -16 0 -16 Q -16 -16 -16 -2 L -16 34 Z"
            fill={accent}
            stroke={ink}
            strokeWidth="2.5"
          />
          <rect x="-36" y="-40" width="72" height="8" fill={accent} stroke={ink} strokeWidth="2.5" rx="3" />
          <rect x="-8" y="-52" width="16" height="12" fill={accent} stroke={ink} strokeWidth="2.5" rx="3" />
          <rect x="-38" y="34" width="76" height="6" fill={ink} opacity="0.25" rx="2" />
          {[0, 1].map((side) => (
            <g key={side}>
              <path
                d={side ? "M 34 -36 Q 58 -22 62 2" : "M -34 -36 Q -58 -22 -62 2"}
                fill="none"
                stroke={ink}
                strokeWidth="2"
                opacity="0.55"
              />
              {[0.25, 0.55, 0.85].map((t, i) => {
                const sx = side ? 34 + t * 26 : -34 - t * 26;
                const sy = -36 + t * 34;
                return (
                  <path
                    key={i}
                    d={`M ${sx} ${sy} l ${side ? 7 : -7} 2 l ${side ? -4 : 4} 8 Z`}
                    fill={accent}
                    opacity={i % 2 ? 0.65 : 1}
                    stroke={ink}
                    strokeWidth="1"
                  >
                    <animateTransform
                      attributeName="transform"
                      type="rotate"
                      dur="2.6s"
                      repeatCount="indefinite"
                      begin={delayAttr(delay + i * 0.3 + side * 0.4)}
                      values={`-6 ${sx} ${sy}; 6 ${sx} ${sy}; -6 ${sx} ${sy}`}
                    />
                  </path>
                );
              })}
            </g>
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
      // the golden gate, cute: two towers, swooping cables, drifting fog
      return (
        <g>
          <path d="M -110 14 L 110 14" stroke={accent} strokeWidth="5" strokeLinecap="round" />
          {[-64, 64].map((x) => (
            <g key={x}>
              <path d={`M ${x - 8} 14 L ${x - 8} -34 M ${x + 8} 14 L ${x + 8} -34`} stroke={accent} strokeWidth="5" strokeLinecap="round" />
              <path d={`M ${x - 12} -18 L ${x + 12} -18 M ${x - 12} -32 L ${x + 12} -32`} stroke={accent} strokeWidth="4" strokeLinecap="round" />
            </g>
          ))}
          <path d="M -110 -6 Q -64 -34 0 2 Q 64 -34 110 -6" fill="none" stroke={accent} strokeWidth="3" />
          {[-32, 0, 32].map((x, i) => (
            <line key={x} x1={x} y1={i === 1 ? 2 : -12} x2={x} y2="14" stroke={accent} strokeWidth="2" opacity="0.7" />
          ))}
          <path d="M -104 30 Q -84 22 -64 30 T -24 30" fill="none" stroke={ink} strokeWidth="3" opacity="0.28" strokeLinecap="round">
            <animateTransform
              attributeName="transform"
              type="translate"
              dur="6s"
              repeatCount="indefinite"
              begin={delayAttr(delay)}
              values="0,0; 26,0; 0,0"
            />
          </path>
          <path d="M 20 34 Q 44 26 68 34 T 108 34" fill="none" stroke={ink} strokeWidth="3" opacity="0.2" strokeLinecap="round">
            <animateTransform
              attributeName="transform"
              type="translate"
              dur="7s"
              repeatCount="indefinite"
              begin={delayAttr(delay + 1)}
              values="0,0; -22,0; 0,0"
            />
          </path>
        </g>
      );
    case "austin":
      // guitar with a lone star, gently strumming
      return (
        <g>
          <g>
            <path d="M -6 -40 L 2 -40 L 4 -6 L -8 -6 Z" fill={ink} opacity="0.75" />
            <circle cx="-2" cy="14" r="22" fill={accent} />
            <circle cx="-2" cy="20" r="12" fill={accent} style={{ filter: "brightness(0.85)" }} />
            <circle cx="-2" cy="10" r="6" fill={ink} />
            <animateTransform
              attributeName="transform"
              type="rotate"
              dur="4s"
              repeatCount="indefinite"
              begin={delayAttr(delay)}
              values="-5 0 14; 5 0 14; -5 0 14"
            />
          </g>
          <path
            d="M 28 -24 L 31 -16 L 39 -16 L 33 -11 L 35 -3 L 28 -8 L 21 -3 L 23 -11 L 17 -16 L 25 -16 Z"
            fill={ink}
            opacity="0.85"
          >
            <animate attributeName="opacity" dur="2.4s" repeatCount="indefinite" begin={delayAttr(delay)} values="0.5;1;0.5" />
          </path>
        </g>
      );
    case "philadelphia":
      // the liberty bell, swinging (crack included)
      return (
        <g>
          <path d="M -20 -34 L 20 -34" stroke={ink} strokeWidth="5" strokeLinecap="round" />
          <g>
            <path d="M -4 -34 L 4 -34 L 4 -28 L -4 -28 Z" fill={ink} opacity="0.7" />
            <path d="M -18 -28 Q -22 4 -26 10 L 26 10 Q 22 4 18 -28 Q 0 -34 -18 -28" fill={accent} />
            <path d="M -26 10 L 26 10 L 26 16 L -26 16 Z" fill={accent} style={{ filter: "brightness(0.82)" }} />
            <path d="M 2 16 L -2 4 L 4 -6" fill="none" stroke={ink} strokeWidth="2" opacity="0.6" />
            <animateTransform
              attributeName="transform"
              type="rotate"
              dur="3.2s"
              repeatCount="indefinite"
              begin={delayAttr(delay)}
              values="-7 0 -34; 7 0 -34; -7 0 -34"
            />
          </g>
        </g>
      );
    case "miami":
      // palm over a sunset ocean, fronds swaying
      return (
        <g>
          <circle cx="30" cy="4" r="14" fill={accent} opacity="0.9">
            <animate attributeName="opacity" dur="2.6s" repeatCount="indefinite" begin={delayAttr(delay)} values="0.7;1;0.7" />
          </circle>
          <path d="M -18 34 Q -14 4 -10 -14" fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round" />
          <g>
            {[-160, -115, -70, -30].map((deg) => (
              <path
                key={deg}
                d="M 0 0 Q 18 -8 32 -2 Q 18 2 0 0"
                fill={accent}
                transform={`translate(-10 -14) rotate(${deg})`}
              />
            ))}
            <animateTransform
              attributeName="transform"
              type="rotate"
              dur="3.6s"
              repeatCount="indefinite"
              begin={delayAttr(delay)}
              values="-4 -10 -14; 4 -10 -14; -4 -10 -14"
            />
          </g>
          <path d="M -44 40 Q -30 32 -16 40 T 12 40 T 40 40" fill="none" stroke={ink} strokeWidth="2.5" opacity="0.3">
            <animateTransform
              attributeName="transform"
              type="translate"
              dur="3s"
              repeatCount="indefinite"
              begin={delayAttr(delay + 0.4)}
              values="0,0; 6,0; 0,0"
            />
          </path>
        </g>
      );
    case "seattle":
      // space needle in light rain
      return (
        <g>
          <path d="M 0 -38 L 0 -30" stroke={ink} strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="0" cy="-24" rx="24" ry="7" fill={accent} />
          <ellipse cx="0" cy="-28" rx="10" ry="4" fill={accent} style={{ filter: "brightness(0.85)" }} />
          <path d="M -10 -18 L -4 34 M 10 -18 L 4 34 M 0 -17 L 0 34" stroke={ink} strokeWidth="3" opacity="0.75" />
          <path d="M -8 8 L 8 8" stroke={ink} strokeWidth="2" opacity="0.5" />
          {[-30, -18, 22, 32].map((x, i) => (
            <line key={x} x1={x} y1={-6 + (i % 2) * 10} x2={x - 3} y2={4 + (i % 2) * 10} stroke={accent} strokeWidth="2.5" strokeLinecap="round" opacity="0.7">
              <animateTransform
                attributeName="transform"
                type="translate"
                dur={`${1.6 + (i % 3) * 0.3}s`}
                repeatCount="indefinite"
                begin={delayAttr(delay + i * 0.2)}
                values="0,-8; 0,14"
              />
            </line>
          ))}
        </g>
      );
    case "dc":
      // the monument + a blinking moon
      return (
        <g>
          <path d="M -5 34 L -2 -30 L 2 -30 L 5 34 Z" fill={accent} />
          <path d="M -2 -30 L 0 -40 L 2 -30 Z" fill={ink} opacity="0.8" />
          <ellipse cx="0" cy="38" rx="34" ry="5" fill={ink} opacity="0.12" />
          <circle cx="30" cy="-22" r="9" fill={ink} opacity="0.7">
            <animate attributeName="opacity" dur="3s" repeatCount="indefinite" begin={delayAttr(delay)} values="0.4;0.8;0.4" />
          </circle>
        </g>
      );
    case "boston":
      // little sailboat on the charles
      return (
        <g>
          <g>
            <path d="M 0 -32 L 0 8" stroke={ink} strokeWidth="3" strokeLinecap="round" />
            <path d="M 0 -30 Q 26 -12 2 4 Z" fill={accent} />
            <path d="M -2 -22 Q -18 -10 -2 2 Z" fill={accent} style={{ filter: "brightness(0.85)" }} />
            <path d="M -18 8 L 18 8 L 10 18 L -10 18 Z" fill={ink} opacity="0.8" />
            <animateTransform
              attributeName="transform"
              type="rotate"
              dur="4s"
              repeatCount="indefinite"
              begin={delayAttr(delay)}
              values="-4 0 8; 4 0 8; -4 0 8"
            />
          </g>
          <path d="M -40 26 Q -26 18 -12 26 T 16 26 T 44 26" fill="none" stroke={accent} strokeWidth="2.5" opacity="0.6">
            <animateTransform
              attributeName="transform"
              type="translate"
              dur="3.2s"
              repeatCount="indefinite"
              begin={delayAttr(delay + 0.3)}
              values="0,0; 6,0; 0,0"
            />
          </path>
        </g>
      );
    case "denver":
      // rockies with a floaty sun
      return (
        <g>
          <path d="M -60 26 L -30 -18 L -8 12 L 12 -26 L 44 26 Z" fill={accent} opacity="0.9" />
          <path d="M -34 -12 L -30 -18 L -25 -11 Q -30 -7 -34 -12 M 7 -17 L 12 -26 L 18 -16 Q 12 -11 7 -17" fill={ink} opacity="0.7" />
          <circle cx="44" cy="-24" r="10" fill={accent} opacity="0.8">
            <animateTransform
              attributeName="transform"
              type="translate"
              dur="4.5s"
              repeatCount="indefinite"
              begin={delayAttr(delay)}
              values="0,0; 0,-5; 0,0"
            />
          </circle>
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
              x2={(60 + Math.cos((deg * Math.PI) / 180) * 36).toFixed(2)}
              y2={(-24 + Math.sin((deg * Math.PI) / 180) * 36).toFixed(2)}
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
            // fixed precision: raw floats stringify differently on
            // server vs client and break hydration
            return (
              <circle
                key={i}
                cx={(Math.cos(a) * r).toFixed(2)}
                cy={(Math.sin(a) * r * 0.5).toFixed(2)}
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

/* ---------- y2k sticker scatter — seeded, so every event gets its own mix ---------- */

type StickerProps = { accent: string; accentB: string; ink: string; delay: number };

/** each sticker draws centered on (0,0) inside a ~44px box */
const STICKERS: Record<string, (p: StickerProps) => JSX.Element> = {
  smiley: ({ accent, ink, delay }) => (
    <g>
      <circle r="20" fill={accent} />
      <circle cx="-7" cy="-5" r="2.6" fill={ink} />
      <circle cx="7" cy="-5" r="2.6" fill={ink} />
      <path d="M -9 5 Q 0 14 9 5" fill="none" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />
      <animateTransform
        attributeName="transform"
        type="rotate"
        dur="5.4s"
        repeatCount="indefinite"
        begin={delayAttr(delay)}
        values="-8;8;-8"
      />
    </g>
  ),
  daisy: ({ accent, accentB, ink, delay }) => (
    <g>
      <g>
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-13"
            rx="7"
            ry="13"
            fill={accentB}
            transform={`rotate(${deg})`}
          />
        ))}
        <animateTransform
          attributeName="transform"
          type="rotate"
          dur="14s"
          repeatCount="indefinite"
          begin={delayAttr(delay)}
          from="0"
          to="360"
        />
      </g>
      <circle r="7" fill={accent} stroke={ink} strokeWidth="1.5" />
    </g>
  ),
  sparkle: ({ accent, delay }) => (
    <g>
      <path d="M 0 -20 Q 3 -3 20 0 Q 3 3 0 20 Q -3 3 -20 0 Q -3 -3 0 -20" fill={accent}>
        <animateTransform
          attributeName="transform"
          type="scale"
          dur="2.6s"
          repeatCount="indefinite"
          begin={delayAttr(delay)}
          values="0.8;1.15;0.8"
        />
      </path>
    </g>
  ),
  heart: ({ accent, ink, delay }) => (
    <g>
      <path
        d="M 0 16 C -20 2 -16 -16 -2 -10 L 0 -7 L 2 -10 C 16 -16 20 2 0 16"
        fill={accent}
        stroke={ink}
        strokeWidth="1.5"
      >
        <animateTransform
          attributeName="transform"
          type="scale"
          dur="1.8s"
          repeatCount="indefinite"
          begin={delayAttr(delay)}
          values="1;1.12;1"
        />
      </path>
    </g>
  ),
  planet: ({ accent, accentB, delay }) => (
    <g>
      <circle r="12" fill={accent} />
      <ellipse rx="22" ry="7" fill="none" stroke={accentB} strokeWidth="2.5" transform="rotate(-18)">
        <animateTransform
          attributeName="transform"
          type="rotate"
          dur="6s"
          repeatCount="indefinite"
          begin={delayAttr(delay)}
          values="-24;-12;-24"
        />
      </ellipse>
    </g>
  ),
  squiggle: ({ accentB, delay }) => (
    <g>
      <path
        d="M -22 0 Q -14 -10 -7 0 T 7 0 T 22 0"
        fill="none"
        stroke={accentB}
        strokeWidth="4"
        strokeLinecap="round"
      >
        <animateTransform
          attributeName="transform"
          type="translate"
          dur="3.4s"
          repeatCount="indefinite"
          begin={delayAttr(delay)}
          values="0,0; 0,-6; 0,0"
        />
      </path>
    </g>
  ),
  wave: ({ accent, accentB, delay }) => (
    <g>
      {[0, 9].map((dy, i) => (
        <path
          key={dy}
          d={`M -24 ${dy} Q -16 ${dy - 8} -8 ${dy} T 8 ${dy} T 24 ${dy}`}
          fill="none"
          stroke={i ? accentB : accent}
          strokeWidth="3.5"
          strokeLinecap="round"
        >
          <animate
            attributeName="d"
            dur="2.8s"
            repeatCount="indefinite"
            begin={delayAttr(delay + i * 0.3)}
            values={`M -24 ${dy} Q -16 ${dy - 8} -8 ${dy} T 8 ${dy} T 24 ${dy};M -24 ${dy} Q -16 ${dy + 8} -8 ${dy} T 8 ${dy} T 24 ${dy};M -24 ${dy} Q -16 ${dy - 8} -8 ${dy} T 8 ${dy} T 24 ${dy}`}
          />
        </path>
      ))}
    </g>
  ),
  sprout: ({ accent, accentB, ink, delay }) => (
    <g>
      <path d="M 0 20 Q -2 4 0 -6" fill="none" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M 0 -4 C -16 -8 -18 -22 -4 -22 C 2 -16 2 -8 0 -4" fill={accent}>
        <animateTransform
          attributeName="transform"
          type="rotate"
          dur="4s"
          repeatCount="indefinite"
          begin={delayAttr(delay)}
          values="-4 0 20; 4 0 20; -4 0 20"
        />
      </path>
      <path d="M 0 2 C 14 -2 18 -14 6 -16 C -1 -11 -1 -3 0 2" fill={accentB}>
        <animateTransform
          attributeName="transform"
          type="rotate"
          dur="4s"
          repeatCount="indefinite"
          begin={delayAttr(delay + 0.6)}
          values="4 0 20; -4 0 20; 4 0 20"
        />
      </path>
    </g>
  ),
  butterfly: ({ accent, accentB, ink, delay }) => (
    <g>
      <g>
        <path d="M -2 0 C -22 -18 -26 2 -3 6 Z" fill={accent} />
        <path d="M -2 4 C -18 16 -6 22 -1 8 Z" fill={accentB} />
        <animateTransform
          attributeName="transform"
          type="scale"
          dur="1.6s"
          repeatCount="indefinite"
          begin={delayAttr(delay)}
          values="1 1; 0.62 1; 1 1"
        />
      </g>
      <g>
        <path d="M 2 0 C 22 -18 26 2 3 6 Z" fill={accent} />
        <path d="M 2 4 C 18 16 6 22 1 8 Z" fill={accentB} />
        <animateTransform
          attributeName="transform"
          type="scale"
          dur="1.6s"
          repeatCount="indefinite"
          begin={delayAttr(delay)}
          values="1 1; 0.62 1; 1 1"
        />
      </g>
      <ellipse cx="0" cy="3" rx="2" ry="8" fill={ink} />
    </g>
  ),
  bolt: ({ accent, ink, delay }) => (
    <g>
      <path
        d="M 4 -20 L -10 2 L -1 2 L -4 20 L 10 -4 L 1 -4 Z"
        fill={accent}
        stroke={ink}
        strokeWidth="1.5"
      >
        <animate
          attributeName="opacity"
          dur="2.2s"
          repeatCount="indefinite"
          begin={delayAttr(delay)}
          values="1;0.55;1;1"
        />
      </path>
    </g>
  ),
  cherries: ({ accent, accentB, ink, delay }) => (
    <g>
      <path d="M -6 4 Q -2 -14 6 -18 M 6 6 Q 4 -10 6 -18" fill="none" stroke={ink} strokeWidth="2" strokeLinecap="round" />
      <path d="M 6 -18 Q 12 -22 16 -18 Q 10 -18 6 -14" fill={accentB} />
      <circle cx="-6" cy="10" r="7" fill={accent}>
        <animateTransform
          attributeName="transform"
          type="translate"
          dur="3s"
          repeatCount="indefinite"
          begin={delayAttr(delay)}
          values="0,0; 0,-3; 0,0"
        />
      </circle>
      <circle cx="7" cy="12" r="7" fill={accent}>
        <animateTransform
          attributeName="transform"
          type="translate"
          dur="3s"
          repeatCount="indefinite"
          begin={delayAttr(delay + 0.5)}
          values="0,0; 0,-3; 0,0"
        />
      </circle>
    </g>
  ),
  star5: ({ accent, ink, delay }) => (
    <g>
      <path
        d="M 0 -18 L 4.9 -5.4 L 18 -5 L 7.6 3.4 L 11.5 16 L 0 8.6 L -11.5 16 L -7.6 3.4 L -18 -5 L -4.9 -5.4 Z"
        fill={accent}
        stroke={ink}
        strokeWidth="1.5"
      >
        <animateTransform
          attributeName="transform"
          type="rotate"
          dur="8s"
          repeatCount="indefinite"
          begin={delayAttr(delay)}
          values="-10;10;-10"
        />
      </path>
    </g>
  ),
  discoball: ({ accent, ink, delay }) => (
    <g>
      <circle r="17" fill="#C9CDD6" stroke={ink} strokeWidth="1.5" />
      {[-11, -3.5, 3.5, 11].map((y) =>
        [-13, -6.5, 0, 6.5, 13].map((x) => (
          <rect
            key={`${x}-${y}`}
            x={x - 2.6}
            y={y - 2.2}
            width="5.2"
            height="4.4"
            fill={(Math.round(x) + Math.round(y)) % 2 ? accent : "#8B93A3"}
            opacity="0.9"
          />
        )),
      )}
      <circle r="17" fill="none" stroke={ink} strokeWidth="1.5" />
      <line x1="0" y1="-17" x2="0" y2="-24" stroke={ink} strokeWidth="1.5" />
      <animateTransform
        attributeName="transform"
        type="rotate"
        dur="6s"
        repeatCount="indefinite"
        begin={delayAttr(delay)}
        values="-6;6;-6"
      />
    </g>
  ),
  cassette: ({ accent, accentB, ink, delay }) => (
    <g>
      <rect x="-22" y="-14" width="44" height="28" rx="3" fill={accent} stroke={ink} strokeWidth="1.6" />
      <rect x="-16" y="-10" width="32" height="12" rx="1.5" fill="#FAFAFA" stroke={ink} strokeWidth="1" />
      <circle cx="-8" cy="-4" r="3.4" fill={ink} />
      <circle cx="8" cy="-4" r="3.4" fill={ink} />
      <rect x="-13" y="6" width="26" height="4" fill={accentB} />
      <g>
        <animateTransform attributeName="transform" type="rotate" dur="1.6s" repeatCount="indefinite" begin={delayAttr(delay)} from="0 -8 -4" to="360 -8 -4" />
      </g>
    </g>
  ),
  eightball: ({ ink, delay }) => (
    <g>
      <circle r="16" fill="#141414" stroke={ink} strokeWidth="1.5" />
      <circle cx="-4" cy="-5" r="4" fill="#FAFAFA" opacity="0.35" />
      <circle cx="2" cy="3" r="8" fill="#FAFAFA" />
      <text x="2" y="7.5" textAnchor="middle" fontSize="11" fontWeight="800" fontFamily="'Orbitron',sans-serif" fill="#141414">8</text>
      <animateTransform attributeName="transform" type="translate" dur="3s" repeatCount="indefinite" begin={delayAttr(delay)} values="0,0; 0,-4; 0,0" />
    </g>
  ),
  lollipop: ({ accent, accentB, ink, delay }) => (
    <g>
      <line x1="0" y1="4" x2="0" y2="20" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
      <circle r="12" fill={accent} stroke={ink} strokeWidth="1.5" />
      <path d="M 0 0 m 0 -9 a 9 9 0 0 1 0 18 a 6 6 0 0 0 0 -12 a 3 3 0 0 1 0 6" fill={accentB} opacity="0.85" />
      <animateTransform attributeName="transform" type="rotate" dur="7s" repeatCount="indefinite" begin={delayAttr(delay)} from="0" to="360" />
    </g>
  ),
  filmstrip: ({ ink, accent, delay }) => (
    <g>
      <rect x="-10" y="-20" width="20" height="40" rx="1.5" fill="#1a1a1a" stroke={ink} strokeWidth="1.2" />
      {[-15, -7.5, 0, 7.5, 15].map((y) => (
        <g key={y}>
          <rect x="-8.5" y={y - 1.4} width="2.4" height="2.8" fill="#FAFAFA" />
          <rect x="6.1" y={y - 1.4} width="2.4" height="2.8" fill="#FAFAFA" />
        </g>
      ))}
      {[-11, -1, 9].map((y) => (
        <rect key={y} x="-4.5" y={y} width="9" height="8" fill={accent} opacity="0.85" />
      ))}
      <animateTransform attributeName="transform" type="translate" dur="4s" repeatCount="indefinite" begin={delayAttr(delay)} values="0,-3; 0,3; 0,-3" />
    </g>
  ),
};

const STICKER_IDS = Object.keys(STICKERS);

/** fixed slots keep stickers out of the logistics box; edges stay busy,
 *  the title-zone slots sit behind the headline at low opacity */
const STICKER_SLOTS = [
  { x: 66, y: 104, scale: 0.85, opacity: 0.45 },
  { x: 654, y: 92, scale: 0.8, opacity: 0.45 },
  // (removed the dead-center title-band slot — it sat right under the
  //  headline and fought the text for contrast)
  { x: 50, y: 340, scale: 1, opacity: 0.85 },
  { x: 670, y: 350, scale: 0.95, opacity: 0.85 },
  { x: 104, y: 482, scale: 1.1, opacity: 0.9 },
  { x: 616, y: 474, scale: 1, opacity: 0.9 },
  { x: 360, y: 496, scale: 0.75, opacity: 0.8 },
];

/** collage mode packs the edges — extra slots on top of the base scatter */
const COLLAGE_EXTRA_SLOTS = [
  { x: 150, y: 170, scale: 0.9, opacity: 0.95 },
  { x: 566, y: 178, scale: 0.85, opacity: 0.95 },
  { x: 40, y: 250, scale: 0.8, opacity: 0.9 },
  { x: 682, y: 258, scale: 0.85, opacity: 0.9 },
  { x: 240, y: 470, scale: 0.9, opacity: 0.95 },
  { x: 486, y: 466, scale: 0.85, opacity: 0.95 },
];

export function StickerScatter({
  seed,
  accent,
  accentB,
  ink,
  dense = false,
}: {
  seed: string;
  accent: string;
  accentB: string;
  ink: string;
  /** collage mode — no slot sits out and the extra edge slots fill in */
  dense?: boolean;
}) {
  // one slot sits out each time so the scatter never reads as a grid —
  // except in collage, where "too much" is the whole point
  const skip = dense ? -1 : Math.floor(motifPhase(seed, 20) * STICKER_SLOTS.length);
  const slots = dense ? [...STICKER_SLOTS, ...COLLAGE_EXTRA_SLOTS] : STICKER_SLOTS;
  return (
    <g aria-hidden>
      {slots.map((slot, i) => {
        if (i === skip) return null;
        const pick = Math.floor(motifPhase(seed, 30 + i) * STICKER_IDS.length);
        // walk the sticker list from a seeded start so neighbors differ
        const Sticker = STICKERS[STICKER_IDS[(pick + i) % STICKER_IDS.length]];
        const rot = (motifPhase(seed, 40 + i) - 0.5) * 36;
        return (
          <g
            key={i}
            transform={`translate(${slot.x} ${slot.y}) rotate(${rot.toFixed(1)}) scale(${slot.scale})`}
            opacity={slot.opacity}
          >
            <Sticker
              accent={accent}
              accentB={accentB}
              ink={ink}
              delay={motifPhase(seed, 50 + i) * 2}
            />
          </g>
        );
      })}
    </g>
  );
}

/* ---------- flair — one big background flourish, the "extra" layer ---------- */

export function FlairLayer({
  kind,
  accent,
  accentB,
  ink,
}: {
  kind: "rays" | "checker" | "halftone" | "scallop" | "grid";
  accent: string;
  accentB: string;
  ink: string;
}) {
  if (kind === "rays") {
    // sunburst out of the top-right corner, spinning very slowly
    return (
      <g aria-hidden transform="translate(720 0)" opacity="0.16">
        <g>
          {Array.from({ length: 12 }, (_, i) => {
            const a = ((i * 15 + 92) * Math.PI) / 180;
            // fixed precision — trig differs by an ulp between server and
            // browser V8 and breaks hydration
            const x = +(Math.cos(a) * 1100).toFixed(2);
            const y = +(Math.sin(a) * 1100).toFixed(2);
            return (
              <polygon
                key={i}
                points={`0,0 ${x},${y} ${(x * 0.96 + 60).toFixed(2)},${(y * 0.96 + 60).toFixed(2)}`}
                fill={i % 2 ? accent : accentB}
              />
            );
          })}
          <animateTransform
            attributeName="transform"
            type="rotate"
            dur="70s"
            repeatCount="indefinite"
            from="0"
            to="15"
          />
        </g>
      </g>
    );
  }
  if (kind === "checker") {
    // checkerboard rails down both edges — gig poster border energy
    const cell = 18;
    const rows = Math.ceil(720 / cell);
    return (
      <g aria-hidden opacity="0.8">
        {Array.from({ length: rows }, (_, r) =>
          [0, 1].map((c) => {
            const on = (r + c) % 2 === 0;
            if (!on) return null;
            return (
              <g key={`${r}-${c}`}>
                <rect x={c * cell} y={r * cell} width={cell} height={cell} fill={accent} />
                <rect
                  x={720 - (c + 1) * cell}
                  y={r * cell}
                  width={cell}
                  height={cell}
                  fill={r % 4 < 2 ? accent : ink}
                />
              </g>
            );
          }),
        )}
      </g>
    );
  }
  if (kind === "scallop") {
    // scalloped edges top + bottom — bakery-box cute
    const r = 20;
    const n = Math.ceil(720 / (r * 2));
    return (
      <g aria-hidden opacity="0.85">
        {Array.from({ length: n + 1 }, (_, i) => (
          <g key={i}>
            <circle cx={i * r * 2} cy={0} r={r} fill={i % 2 ? accent : accentB} />
            <circle cx={i * r * 2 + r} cy={720} r={r} fill={i % 2 ? accentB : accent} />
          </g>
        ))}
      </g>
    );
  }
  if (kind === "grid") {
    // notebook grid — diy zine energy
    const lines: JSX.Element[] = [];
    for (let p = 36; p < 720; p += 36) {
      lines.push(
        <line key={`v${p}`} x1={p} y1="0" x2={p} y2="720" stroke={accentB} strokeWidth="1.5" />,
        <line key={`h${p}`} x1="0" y1={p} x2="720" y2={p} stroke={accentB} strokeWidth="1.5" />,
      );
    }
    return (
      <g aria-hidden opacity="0.14">
        {lines}
      </g>
    );
  }
  // halftone — dot grid swelling out of the bottom-left
  const dots: JSX.Element[] = [];
  for (let gy = 0; gy < 9; gy++) {
    for (let gx = 0; gx < 9; gx++) {
      const x = 30 + gx * 34;
      const y = 690 - gy * 34;
      const d = Math.hypot(gx, gy);
      if (d > 8.6) continue;
      const r = Math.max(1.4, 9 - d).toFixed(2);
      dots.push(
        <circle key={`${gx}-${gy}`} cx={x} cy={y} r={r} fill={gx % 2 === gy % 2 ? accentB : accent} />,
      );
    }
  }
  return (
    <g aria-hidden opacity="0.3">
      {dots}
    </g>
  );
}

/* ---------- phrase scraps — the meme cut-outs the refs live on ---------- */

/** the quip library — seeded per event, so every poster gets two. crisp
 *  because WE print them (ai text comes out garbled). swap freely as the
 *  internet moves. */
const QUIPS = [
  "a little bit dramatic",
  "no thoughts just vibes",
  "be there or whatever",
  "it's giving main event",
  "extremely limited seats",
  "you had to be there",
  "phones down, delusion up",
  "this is the sign",
  "gatekept until now",
  "not a networking event",
];

export function PhraseScraps({
  seed,
  accent,
  ink,
}: {
  seed: string;
  accent: string;
  ink: string;
}) {
  const spots = [
    { x: 128, y: 322, rot: -7 },
    { x: 578, y: 305, rot: 6 },
  ];
  return (
    <g aria-hidden>
      {spots.map((sp, i) => {
        const quip = QUIPS[Math.floor(motifPhase(seed, 60 + i * 3) * QUIPS.length)];
        const w = quip.length * 8.2 + 26;
        const dark = i % 2 === 0;
        return (
          <g key={i} transform={`translate(${sp.x} ${sp.y}) rotate(${sp.rot})`}>
            <rect x={-w / 2 + 3} y={-11} width={w} height={30} fill={ink} opacity="0.2" />
            <rect
              x={-w / 2}
              y={-15}
              width={w}
              height={30}
              fill={dark ? ink : "#FFFFFF"}
              stroke={dark ? undefined : ink}
              strokeWidth={dark ? 0 : 1.5}
            />
            <text
              y={6}
              textAnchor="middle"
              fontSize="14"
              fontWeight="800"
              fontFamily="'Bungee', sans-serif"
              fill={dark ? "#FFFFFF" : accent}
              style={{ textTransform: "uppercase" }}
            >
              {quip}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/* ---------- collage — torn-paper scraps + washi tape, handmade scrapbook ---------- */

/** a ragged rectangle: straight sides, hand-torn top + bottom. deterministic
 *  jitter (motifPhase) so server and client render the identical edge. */
function tornPath(w: number, h: number, seed: string, base: number): string {
  const steps = 6;
  const dx = w / steps;
  const top: string[] = [];
  const bot: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const x = -w / 2 + i * dx;
    const jt = (motifPhase(seed, base + i) - 0.5) * 9;
    const jb = (motifPhase(seed, base + 20 + i) - 0.5) * 9;
    top.push(`${x.toFixed(1)} ${(-h / 2 + jt).toFixed(1)}`);
    bot.unshift(`${x.toFixed(1)} ${(h / 2 + jb).toFixed(1)}`);
  }
  return `M ${top.join(" L ")} L ${bot.join(" L ")} Z`;
}

/** one paper cut-out — drop shadow, torn body, a lighter deckle highlight.
 *  children render CLIPPED to the torn shape, so scraps can carry patterns
 *  and big graphics without spilling over their ripped edges. */
function Scrap({
  w,
  h,
  fill,
  ink,
  seed,
  base,
  children,
}: {
  w: number;
  h: number;
  fill: string;
  ink: string;
  seed: string;
  base: number;
  children?: React.ReactNode;
}) {
  const d = tornPath(w, h, seed, base);
  const clipId = `scrap-${base}-${w}-${h}`;
  return (
    <g>
      <clipPath id={clipId}>
        <path d={d} />
      </clipPath>
      <path d={d} fill={ink} opacity="0.16" transform="translate(5 6)" />
      <path d={d} fill={fill} stroke={ink} strokeWidth="1" strokeOpacity="0.12" />
      {children && <g clipPath={`url(#${clipId})`}>{children}</g>}
    </g>
  );
}

export type ScrapPattern = "dots" | "polka" | "stripes" | "gingham" | "leopard";

/** printed-paper textures — the trend wallpaper that makes scraps read as
 *  cut from real material: halftone, big polka dots, stripes, gingham,
 *  leopard. all drawn, all free. */
function PatternFill({ kind, color, w, h }: { kind: ScrapPattern; color: string; w: number; h: number }) {
  if (kind === "dots") {
    const dots: JSX.Element[] = [];
    for (let y = -h / 2 + 10; y < h / 2; y += 18)
      for (let x = -w / 2 + 10; x < w / 2; x += 18)
        dots.push(<circle key={`${x}${y}`} cx={x} cy={y} r={3.2} fill={color} opacity="0.55" />);
    return <g>{dots}</g>;
  }
  if (kind === "polka") {
    // BIG offset polka dots — the trending one
    const dots: JSX.Element[] = [];
    let row = 0;
    for (let y = -h / 2 + 12; y < h / 2 + 12; y += 26, row++)
      for (let x = -w / 2 + (row % 2 ? 26 : 12); x < w / 2 + 12; x += 30)
        dots.push(<circle key={`${x}${y}`} cx={x} cy={y} r={8} fill={color} opacity="0.9" />);
    return <g>{dots}</g>;
  }
  if (kind === "gingham") {
    const bands: JSX.Element[] = [];
    for (let x = -w / 2; x < w / 2; x += 22)
      bands.push(<rect key={`v${x}`} x={x} y={-h / 2} width={11} height={h} fill={color} opacity="0.35" />);
    for (let y = -h / 2; y < h / 2; y += 22)
      bands.push(<rect key={`h${y}`} x={-w / 2} y={y} width={w} height={11} fill={color} opacity="0.35" />);
    return <g>{bands}</g>;
  }
  if (kind === "leopard") {
    const spots: JSX.Element[] = [];
    let n = 0;
    for (let y = -h / 2 + 14; y < h / 2; y += 26)
      for (let x = -w / 2 + 14 + (n % 2) * 12; x < w / 2; x += 32, n++) {
        const r = 7 + (n % 3) * 2;
        spots.push(
          <g key={`${x}${y}`} transform={`translate(${x} ${y}) rotate(${(n * 47) % 360})`}>
            <ellipse rx={r} ry={r * 0.75} fill="#C99753" />
            <path
              d={`M ${-r} 0 A ${r} ${r * 0.75} 0 0 1 ${r * 0.3} ${-r * 0.7}`}
              fill="none"
              stroke="#211D17"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d={`M ${r * 0.8} ${r * 0.3} A ${r} ${r * 0.75} 0 0 1 ${-r * 0.4} ${r * 0.72}`}
              fill="none"
              stroke="#211D17"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>,
        );
      }
    return <g>{spots}</g>;
  }
  const lines: JSX.Element[] = [];
  for (let i = -w; i < w; i += 16)
    lines.push(
      <line key={i} x1={i} y1={-h / 2 - 8} x2={i + h} y2={h / 2 + 8} stroke={color} strokeWidth="6" opacity="0.5" />,
    );
  return <g>{lines}</g>;
}

/** a strip of washi tape across a corner — translucent, torn ends */
function Tape({
  len,
  color,
  ink,
}: {
  len: number;
  color: string;
  ink: string;
}) {
  const h = 26;
  // torn ends: little triangular notches so it reads as ripped, not cut
  const d = `M ${-len / 2} ${-h / 2} l 6 4 l -6 4 l 6 5 l -6 4 l ${len} 0 l -6 -4 l 6 -5 l -6 -4 l 6 -4 Z`;
  return (
    <g opacity="0.62">
      <path d={d} fill={color} />
      <rect x={-len / 2} y={-h / 2} width={len} height={h} fill={ink} opacity="0.06" />
      {/* two darker seams down the tape for that shiny-plastic read */}
      <line x1={-len / 2} y1={-h / 4} x2={len / 2} y2={-h / 4} stroke={ink} strokeWidth="0.75" opacity="0.12" />
      <line x1={-len / 2} y1={h / 4} x2={len / 2} y2={h / 4} stroke="#FFFFFF" strokeWidth="0.75" opacity="0.35" />
    </g>
  );
}

/** The collage bed: torn scraps behind the type + tape holding it all down.
 *  Sits between the sheet and the stickers; the title/logistics render over it. */
export function CollageLayer({
  accent,
  accentB,
  ink,
  seed,
}: {
  accent: string;
  accentB: string;
  ink: string;
  seed: string;
}) {
  const P = "#FFFFFF";
  // pack the whole page like a real scrapbook — and every scrap CARRIES
  // something: a hero graphic or a printed pattern. blank paper reads empty
  // no matter how many pieces are on the page.
  const scraps: {
    x: number;
    y: number;
    w: number;
    h: number;
    rot: number;
    fill: string;
    /** what's printed on this scrap */
    art?: string; // sticker id, drawn big
    pattern?: ScrapPattern;
  }[] = [
    // editorial palette, like the refs: mostly white/cream + one black scrap;
    // the accents appear as pops — not a rainbow of construction paper
    { x: 120, y: 150, w: 168, h: 128, rot: -9, fill: P, art: "discoball" },
    { x: 596, y: 150, w: 150, h: 128, rot: 9, fill: P, pattern: "polka" },
    { x: 80, y: 350, w: 138, h: 170, rot: 6, fill: P, art: "cherries" },
    { x: 648, y: 356, w: 140, h: 176, rot: -8, fill: "#EFE3C8", pattern: "leopard" },
    { x: 300, y: 372, w: 210, h: 150, rot: 2, fill: P, art: "cassette" },
    { x: 470, y: 470, w: 150, h: 128, rot: -5, fill: ink, art: "star5" },
    { x: 180, y: 500, w: 150, h: 118, rot: 7, fill: "#FFF9EC", pattern: "gingham" },
  ];
  // "polaroid" cut-outs — white frame, and a little graphic IN the window
  const polas: { x: number; y: number; s: number; rot: number; tint: string; art: string }[] = [
    { x: 250, y: 300, s: 96, rot: -7, tint: accentB, art: "heart" },
    { x: 560, y: 430, s: 92, rot: 8, tint: accent, art: "daisy" },
  ];
  const tapes: { x: number; y: number; len: number; rot: number; color: string }[] = [
    { x: 118, y: 96, len: 92, rot: -32, color: accent },
    { x: 604, y: 102, len: 92, rot: 30, color: accentB },
    { x: 84, y: 322, len: 84, rot: 44, color: accentB },
    { x: 664, y: 330, len: 84, rot: -42, color: accent },
    { x: 300, y: 320, len: 96, rot: -4, color: P },
    { x: 470, y: 418, len: 80, rot: 6, color: accentB },
  ];
  // crayon margin scribbles — hearts, stars, arrows drawn twice with a
  // slight offset so they read hand-scrawled, not vector clipart
  const scribble = (d: string, color: string, sw = 3) => (
    <>
      <path d={d} fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" opacity="0.85" />
      <path d={d} fill="none" stroke={color} strokeWidth={sw * 0.6} strokeLinecap="round" opacity="0.5" transform="translate(2 1.5) rotate(1)" />
    </>
  );
  const HEART = "M 0 8 C -12 -4 -8 -14 -1 -8 L 0 -6 L 1 -8 C 8 -14 12 -4 0 8";
  const STAR = "M 0 -10 L 2.5 -3 L 10 -3 L 4 2 L 6 9 L 0 5 L -6 9 L -4 2 L -10 -3 L -2.5 -3 Z";
  const scribbles: { x: number; y: number; d: string; color: string; s: number; rot: number }[] = [
    { x: 46, y: 240, d: HEART, color: accent, s: 1.4, rot: -14 },
    { x: 690, y: 250, d: STAR, color: ink, s: 1.5, rot: 12 },
    { x: 40, y: 470, d: STAR, color: ink, s: 1.2, rot: -8 },
    { x: 694, y: 486, d: HEART, color: accent, s: 1.3, rot: 18 },
    { x: 400, y: 300, d: HEART, color: accentB, s: 1.1, rot: 8 },
    { x: 240, y: 240, d: STAR, color: accent, s: 1, rot: 20 },
    { x: 560, y: 320, d: HEART, color: ink, s: 0.9, rot: -20 },
  ];

  // print a hero graphic on a scrap, sized to it, in contrast inks
  const heroOn = (fillHex: string, art: string, w: number, h: number, i: number) => {
    const Sticker = STICKERS[art];
    if (!Sticker) return null;
    const onColored = fillHex !== P;
    const k = Math.min(w, h) / 46; // stickers draw in a ~44px box
    return (
      <g transform={`scale(${(k * 0.82).toFixed(2)})`}>
        <Sticker
          accent={onColored ? P : accent}
          accentB={onColored ? "#FBE39C" : accentB}
          ink={ink}
          delay={motifPhase(seed, 70 + i) * 2}
        />
      </g>
    );
  };

  return (
    <g aria-hidden>
      {scraps.map((s, i) => (
        <g key={`s${i}`} transform={`translate(${s.x} ${s.y}) rotate(${s.rot})`}>
          <Scrap w={s.w} h={s.h} fill={s.fill} ink={ink} seed={seed} base={100 + i * 40}>
            {s.pattern && (
              <PatternFill
                kind={s.pattern}
                color={s.fill === P ? accentB : accent}
                w={s.w}
                h={s.h}
              />
            )}
            {s.art && heroOn(s.fill, s.art, s.w, s.h, i)}
          </Scrap>
        </g>
      ))}
      {polas.map((p, i) => {
        const Sticker = STICKERS[p.art];
        return (
          <g key={`p${i}`} transform={`translate(${p.x} ${p.y}) rotate(${p.rot})`}>
            <rect x={-p.s / 2} y={-p.s / 2} width={p.s} height={p.s + 20} fill={P} stroke={ink} strokeWidth="1.5" />
            <rect x={-p.s / 2 + 6} y={-p.s / 2 + 6} width={p.s - 12} height={p.s - 12} fill={p.tint} opacity="0.35" />
            {Sticker && (
              <g transform={`scale(${(p.s / 58).toFixed(2)})`}>
                <Sticker accent={p.tint} accentB={ink} ink={ink} delay={motifPhase(seed, 80 + i) * 2} />
              </g>
            )}
            <rect x={-p.s / 2 + 6} y={-p.s / 2 + 6} width={p.s - 12} height={p.s - 12} fill="none" stroke={ink} strokeWidth="0.75" opacity="0.4" />
          </g>
        );
      })}
      {tapes.map((t, i) => (
        <g key={`t${i}`} transform={`translate(${t.x} ${t.y}) rotate(${t.rot})`}>
          <Tape len={t.len} color={t.color} ink={ink} />
        </g>
      ))}
      {scribbles.map((s, i) => (
        <g
          key={`sc${i}`}
          transform={`translate(${s.x} ${s.y}) rotate(${s.rot}) scale(${s.s})`}
        >
          {scribble(s.d, s.color)}
        </g>
      ))}
    </g>
  );
}
