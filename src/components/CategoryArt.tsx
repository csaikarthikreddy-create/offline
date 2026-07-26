/** Category tile art — drawn scrapbook collages in the poster's own visual
 *  language (cream stock, torn scraps, washi tape, thick-ink doodles, loud
 *  inks) instead of stock illustration PNGs. One scene per category, all
 *  SVG: crisp at any size, zero assets to ship. */

const INK = "#211D17";
const CREAM = "#F5ECD8";

function Tape({ x, y, w = 54, rot, color }: { x: number; y: number; w?: number; rot: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`} opacity="0.7">
      <rect x={-w / 2} y={-9} width={w} height={18} fill={color} />
      <rect x={-w / 2} y={-9} width={w} height={18} fill={INK} opacity="0.06" />
    </g>
  );
}

function Scrap({ x, y, w, h, rot, fill }: { x: number; y: number; w: number; h: number; rot: number; fill: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x={-w / 2 + 4} y={-h / 2 + 5} width={w} height={h} fill={INK} opacity="0.15" />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} fill={fill} stroke={INK} strokeWidth="1.2" strokeOpacity="0.15" />
    </g>
  );
}

function Sparkle({ x, y, s, color }: { x: number; y: number; s: number; color: string }) {
  return (
    <path
      d={`M ${x} ${y - s} Q ${x + s * 0.15} ${y - s * 0.15} ${x + s} ${y} Q ${x + s * 0.15} ${y + s * 0.15} ${x} ${y + s} Q ${x - s * 0.15} ${y + s * 0.15} ${x - s} ${y} Q ${x - s * 0.15} ${y - s * 0.15} ${x} ${y - s}`}
      fill={color}
    />
  );
}

/* ---------- the six scenes (400×300 canvas) ---------- */

function PartiesScene() {
  return (
    <>
      <Scrap x={90} y={190} w={120} h={110} rot={-8} fill="#FF2D92" />
      <Scrap x={330} y={90} w={110} h={100} rot={10} fill="#7C3AED" />
      <Scrap x={300} y={230} w={130} h={90} rot={-5} fill="#FFFFFF" />
      {/* disco ball */}
      <g transform="translate(200 120)">
        <line x1="0" y1="-78" x2="0" y2="-52" stroke={INK} strokeWidth="3" />
        <circle r="52" fill="#C9CDD6" stroke={INK} strokeWidth="3" />
        {[-36, -12, 12, 36].map((y) =>
          [-40, -20, 0, 20, 40].map((x) => (
            <rect key={`${x}${y}`} x={x - 8} y={y - 7} width="16" height="14" fill={(x + y) % 40 === 0 ? "#FF2D92" : "#8B93A3"} opacity="0.9" />
          )),
        )}
        <circle r="52" fill="none" stroke={INK} strokeWidth="3" />
      </g>
      {/* drink cups */}
      <g transform="translate(90 185) rotate(-6)">
        <path d="M -18 -25 L 18 -25 L 12 30 L -12 30 Z" fill="#FFD23F" stroke={INK} strokeWidth="2.5" />
        <line x1="-15" y1="-10" x2="15" y2="-10" stroke={INK} strokeWidth="2" opacity="0.4" />
        <line x1="8" y1="-38" x2="2" y2="-20" stroke="#FF2D92" strokeWidth="3.5" strokeLinecap="round" />
      </g>
      <g transform="translate(320 225) rotate(8)">
        <path d="M -16 -22 L 16 -22 L 11 26 L -11 26 Z" fill="#3BCEAC" stroke={INK} strokeWidth="2.5" />
      </g>
      <Sparkle x={330} y={70} s={16} color="#FFD23F" />
      <Sparkle x={60} y={80} s={20} color="#FF2D92" />
      {/* martini — the nightlife stamp */}
      <g transform="translate(352 165) rotate(8)">
        <path d="M -20 -22 L 20 -22 L 2 2 L 2 24 M -10 24 L 14 24" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        <path d="M -14 -18 L 14 -18 L 1 -2 Z" fill="#3BCEAC" />
        <circle cx="10" cy="-26" r="4" fill="#FF2D92" stroke={INK} strokeWidth="1.5" />
      </g>
      <Tape x={200} y={30} rot={-4} color="#0EA5E9" />
    </>
  );
}

function BirthdaysScene() {
  return (
    <>
      <Scrap x={80} y={110} w={110} h={110} rot={7} fill="#0EA5E9" />
      <Scrap x={330} y={200} w={120} h={100} rot={-8} fill="#FF8FAB" />
      {/* the cake */}
      <g transform="translate(200 170)">
        <rect x="-70" y="20" width="140" height="18" rx="4" fill={INK} />
        <path d="M -58 20 L -58 -18 Q 0 -34 58 -18 L 58 20 Z" fill="#FF2D92" stroke={INK} strokeWidth="3" />
        <path d="M -58 -14 Q -40 0 -24 -12 Q -8 2 8 -12 Q 24 2 40 -12 Q 50 -4 58 -14 L 58 -18 Q 0 -34 -58 -18 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
        {[-36, 0, 36].map((x, i) => (
          <g key={x}>
            <rect x={x - 4} y={-52} width="8" height="26" fill={["#FFD23F", "#3BCEAC", "#7C3AED"][i]} stroke={INK} strokeWidth="2" />
            <ellipse cx={x} cy={-58} rx="5" ry="8" fill="#FF6B35" stroke={INK} strokeWidth="1.5" />
          </g>
        ))}
      </g>
      {/* balloons */}
      <g transform="translate(70 90)">
        <ellipse rx="24" ry="30" fill="#FFD23F" stroke={INK} strokeWidth="2.5" />
        <path d="M 0 30 Q 8 48 -4 66" fill="none" stroke={INK} strokeWidth="2" />
      </g>
      <g transform="translate(340 80)">
        <ellipse rx="22" ry="28" fill="#7C3AED" stroke={INK} strokeWidth="2.5" />
        <path d="M 0 28 Q -8 46 4 62" fill="none" stroke={INK} strokeWidth="2" />
      </g>
      {[
        [140, 60, "#FF2D92"], [250, 48, "#3BCEAC"], [300, 120, "#FFD23F"], [110, 240, "#7C3AED"], [290, 260, "#FF6B35"],
      ].map(([x, y, c], i) => (
        <rect key={i} x={Number(x)} y={Number(y)} width="10" height="14" rx="2" fill={String(c)} transform={`rotate(${i * 30} ${x} ${y})`} />
      ))}
      <Tape x={200} y={278} rot={3} color="#3BCEAC" />
    </>
  );
}

function WorkshopsScene() {
  return (
    <>
      <Scrap x={320} y={90} w={120} h={100} rot={-9} fill="#FFD23F" />
      <Scrap x={80} y={220} w={110} h={100} rot={6} fill="#B57BFF" />
      {/* yarn ball */}
      <g transform="translate(140 130)">
        <circle r="44" fill="#FF2D92" stroke={INK} strokeWidth="3" />
        <path d="M -40 -14 Q 0 -34 40 -14 M -44 6 Q 0 -12 44 6 M -38 24 Q 0 8 38 24" fill="none" stroke={INK} strokeWidth="2.5" opacity="0.6" />
        <path d="M 40 18 Q 90 30 120 90" fill="none" stroke="#FF2D92" strokeWidth="4" strokeLinecap="round" />
      </g>
      {/* paint brush */}
      <g transform="translate(290 190) rotate(35)">
        <rect x="-8" y="-70" width="16" height="80" rx="6" fill="#0EA5E9" stroke={INK} strokeWidth="2.5" />
        <path d="M -8 10 L 8 10 L 5 42 Q 0 52 -5 42 Z" fill="#FFD23F" stroke={INK} strokeWidth="2.5" />
      </g>
      {/* paint blobs */}
      <path d="M 250 250 q 14 -18 30 -4 q 18 12 2 26 q -20 14 -32 -2 q -8 -12 0 -20" fill="#3BCEAC" stroke={INK} strokeWidth="2" />
      <path d="M 60 90 q 10 -14 24 -4 q 14 10 2 22 q -16 10 -26 -2 q -6 -8 0 -16" fill="#FF6B35" stroke={INK} strokeWidth="2" />
      {/* scissors-ish X */}
      <g transform="translate(340 240)">
        <line x1="-16" y1="-16" x2="16" y2="16" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <line x1="16" y1="-16" x2="-16" y2="16" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <circle cx="-20" cy="20" r="7" fill="none" stroke={INK} strokeWidth="3" />
        <circle cx="20" cy="20" r="7" fill="none" stroke={INK} strokeWidth="3" />
      </g>
      <Sparkle x={210} y={60} s={16} color="#7C3AED" />
      <Tape x={110} y={40} rot={-6} color="#FF8FAB" />
    </>
  );
}

function YogaScene() {
  return (
    <>
      <Scrap x={330} y={110} w={120} h={100} rot={8} fill="#3BCEAC" />
      <Scrap x={70} y={100} w={100} h={90} rot={-7} fill="#FFFFFF" />
      {/* big sun */}
      <g transform="translate(200 110)">
        <circle r="46" fill="#FFD23F" stroke={INK} strokeWidth="3" />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return (
            <line
              key={i}
              x1={(Math.cos(a) * 56).toFixed(1)}
              y1={(Math.sin(a) * 56).toFixed(1)}
              x2={(Math.cos(a) * 74).toFixed(1)}
              y2={(Math.sin(a) * 74).toFixed(1)}
              stroke="#FF6B35"
              strokeWidth="5"
              strokeLinecap="round"
            />
          );
        })}
        {/* shades, not a smiley — golden hour, not a nursery */}
        <g>
          <rect x="-26" y="-12" width="20" height="13" rx="4" fill={INK} />
          <rect x="6" y="-12" width="20" height="13" rx="4" fill={INK} />
          <line x1="-6" y1="-7" x2="6" y2="-7" stroke={INK} strokeWidth="3" />
        </g>
      </g>
      {/* grass */}
      {Array.from({ length: 16 }, (_, i) => {
        const x = 20 + i * 24;
        const h = 26 + ((i * 37) % 22);
        return (
          <path
            key={i}
            d={`M ${x} 300 Q ${x + 5} ${300 - h} ${x + ((i % 3) - 1) * 10} ${292 - h}`}
            fill="none"
            stroke="#00A95C"
            strokeWidth="5"
            strokeLinecap="round"
          />
        );
      })}
      {/* daisies in the grass */}
      {[[90, 255], [300, 262], [200, 268]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <ellipse key={deg} cx="0" cy="-10" rx="5" ry="10" fill="#FFFFFF" stroke={INK} strokeWidth="1.2" transform={`rotate(${deg})`} />
          ))}
          <circle r="6" fill="#FFD23F" stroke={INK} strokeWidth="1.5" />
        </g>
      ))}
      <Tape x={330} y={62} rot={5} color="#FF8FAB" />
    </>
  );
}

function SportsScene() {
  return (
    <>
      <Scrap x={90} y={100} w={110} h={100} rot={-8} fill="#0EA5E9" />
      <Scrap x={320} y={220} w={120} h={100} rot={6} fill="#FFD23F" />
      {/* tennis ball */}
      <g transform="translate(120 110)">
        <circle r="42" fill="#7CB518" stroke={INK} strokeWidth="3" />
        <path d="M -30 -30 Q 10 0 -30 30 M 30 -30 Q -10 0 30 30" fill="none" stroke="#FFFFFF" strokeWidth="4" />
      </g>
      {/* 8 ball */}
      <g transform="translate(280 120)">
        <circle r="38" fill="#141414" stroke={INK} strokeWidth="3" />
        <circle cx="-10" cy="-12" r="9" fill="#FAFAFA" opacity="0.3" />
        <circle r="16" fill="#FFFFFF" />
        <text y="7" textAnchor="middle" fontSize="22" fontWeight="800" fontFamily="Arial Black, sans-serif" fill="#141414">8</text>
      </g>
      {/* medal */}
      <g transform="translate(200 230)">
        <path d="M -14 -50 L 14 -50 L 8 -18 L -8 -18 Z" fill="#FF2D92" stroke={INK} strokeWidth="2.5" />
        <circle r="26" cy="6" fill="#FFD23F" stroke={INK} strokeWidth="3" />
        <path d="M 0 -12 L 5 0 L 17 0 L 8 8 L 11 20 L 0 13 L -11 20 L -8 8 L -17 0 L -5 0 Z" fill={INK} transform="translate(0 6) scale(0.9)" />
      </g>
      {/* lightning */}
      <path d="M 350 60 L 330 96 L 344 96 L 338 128 L 362 88 L 348 88 Z" fill="#FF6B35" stroke={INK} strokeWidth="2.5" />
      <Sparkle x={60} y={230} s={18} color="#FF2D92" />
      <Tape x={200} y={32} rot={-3} color="#7CB518" />
    </>
  );
}

function MoreScene() {
  return (
    <>
      <Scrap x={90} y={200} w={120} h={100} rot={7} fill="#FF6B35" />
      <Scrap x={320} y={100} w={110} h={100} rot={-9} fill="#3BCEAC" />
      {/* dice */}
      <g transform="translate(140 110) rotate(-12)">
        <rect x="-36" y="-36" width="72" height="72" rx="12" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
        {[[-16, -16], [16, -16], [0, 0], [-16, 16], [16, 16]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="7" fill="#FF2D92" />
        ))}
      </g>
      {/* cassette */}
      <g transform="translate(280 210) rotate(6)">
        <rect x="-52" y="-32" width="104" height="64" rx="6" fill="#7C3AED" stroke={INK} strokeWidth="3" />
        <rect x="-38" y="-20" width="76" height="26" rx="4" fill="#FAFAFA" stroke={INK} strokeWidth="2" />
        <circle cx="-18" cy="-7" r="8" fill={INK} />
        <circle cx="18" cy="-7" r="8" fill={INK} />
        <rect x="-30" y="14" width="60" height="9" fill="#FFD23F" />
      </g>
      {/* big ? chip */}
      <g transform="translate(330 70) rotate(9)">
        <rect x="-26" y="-28" width="52" height="56" rx="6" fill="#FFD23F" stroke={INK} strokeWidth="3" />
        <text y="14" textAnchor="middle" fontSize="42" fontWeight="900" fontFamily="Arial Black, sans-serif" fill={INK}>?</text>
      </g>
      <Sparkle x={60} y={80} s={20} color="#FF2D92" />
      <Sparkle x={210} y={260} s={14} color="#0EA5E9" />
      {/* cherries — the y2k stamp */}
      <g transform="translate(70 255)">
        <path d="M -8 2 Q -2 -20 10 -26 M 8 4 Q 6 -14 10 -26" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
        <path d="M 10 -26 Q 18 -32 24 -26 Q 16 -26 10 -20" fill="#00A95C" />
        <circle cx="-8" cy="10" r="9" fill="#F43F5E" stroke={INK} strokeWidth="2" />
        <circle cx="9" cy="12" r="9" fill="#F43F5E" stroke={INK} strokeWidth="2" />
      </g>
      <Tape x={140} y={36} rot={4} color="#FF2D92" />
    </>
  );
}

const SCENES: Record<string, () => React.ReactNode> = {
  parties: PartiesScene,
  birthdays: BirthdaysScene,
  workshops: WorkshopsScene,
  yoga: YogaScene,
  sports: SportsScene,
  more: MoreScene,
};

export default function CategoryArt({
  id,
  className = "",
}: {
  id: string;
  className?: string;
}) {
  const Scene = SCENES[id] ?? MoreScene;
  return (
    <svg
      viewBox="0 0 400 300"
      className={className}
      role="img"
      aria-label={id}
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width="400" height="300" fill={CREAM} />
      {/* faint notebook grid so the paper reads as paper */}
      {Array.from({ length: 9 }, (_, i) => (
        <line key={`v${i}`} x1={(i + 1) * 40} y1="0" x2={(i + 1) * 40} y2="300" stroke={INK} strokeWidth="0.75" opacity="0.05" />
      ))}
      {Array.from({ length: 7 }, (_, i) => (
        <line key={`h${i}`} x1="0" y1={(i + 1) * 40} x2="400" y2={(i + 1) * 40} stroke={INK} strokeWidth="0.75" opacity="0.05" />
      ))}
      <Scene />
    </svg>
  );
}
