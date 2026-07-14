import type { CSSProperties } from "react";

/** Poster-only typography — loaded inside the SVG, never the app shell. */
export const POSTER_FONT_URL =
  "https://fonts.googleapis.com/css2?family=Bungee&family=Bungee+Shade&family=Dela+Gothic+One&family=Instrument+Serif:ital@1&family=Monoton&family=Orbitron:wght@500;700&family=Rubik+Glitch&family=Rubik+Mono+One&family=Shrikhand&family=Titan+One&family=Unbounded:wght@800;900&display=swap";

export const POSTER_FONT_STYLES = `
@import url('${POSTER_FONT_URL}');

.poster-type-title {
  font-weight: 400;
  text-transform: lowercase;
}

.poster-type-vibe {
  font-family: 'Monoton', cursive;
  font-weight: 400;
  letter-spacing: 0.06em;
}

.poster-type-meta {
  font-family: 'Orbitron', sans-serif;
  font-weight: 700;
}

.poster-type-pop {
  font-family: 'Bungee', cursive;
  font-weight: 400;
}

/* the flick — the title's last word slips into an elegant italic serif,
   "murder at the MANOR" energy */
.poster-title-flick {
  font-family: 'Instrument Serif', serif;
  font-style: italic;
  font-weight: 400;
  letter-spacing: 0;
}

@keyframes posterTitleWobble {
  0%, 100% { transform: rotate(-0.7deg); }
  50% { transform: rotate(0.8deg); }
}
@media (prefers-reduced-motion: no-preference) {
  .poster-title-live {
    animation: posterTitleWobble 7s ease-in-out infinite;
    transform-origin: 10% 85%;
  }
}
`.trim();

/** Title display faces — picked by the design spec or seeded per event.
 *  sizeFactor compensates for each face's width so long titles still fit. */
export type TitleFontId =
  | "dela"
  | "bungeeShade"
  | "rubikMono"
  | "unbounded"
  | "shrikhand"
  | "titan"
  | "bungee"
  | "glitch";

export const TITLE_FONTS: Record<
  TitleFontId,
  { family: string; sizeFactor: number; label: string }
> = {
  dela: { family: "'Dela Gothic One', sans-serif", sizeFactor: 1, label: "chunky" },
  bungeeShade: { family: "'Bungee Shade', cursive", sizeFactor: 0.92, label: "3d flyer" },
  rubikMono: { family: "'Rubik Mono One', monospace", sizeFactor: 0.76, label: "blocky y2k" },
  unbounded: { family: "'Unbounded', sans-serif", sizeFactor: 0.88, label: "round futurist" },
  shrikhand: { family: "'Shrikhand', serif", sizeFactor: 0.95, label: "juicy retro" },
  titan: { family: "'Titan One', sans-serif", sizeFactor: 0.95, label: "bubble" },
  bungee: { family: "'Bungee', cursive", sizeFactor: 0.84, label: "block letters" },
  glitch: { family: "'Rubik Glitch', system-ui", sizeFactor: 0.84, label: "glitch" },
};

export const TITLE_FONT_IDS = Object.keys(TITLE_FONTS) as TitleFontId[];

/** Title treatments — pure CSS so they survive the html-to-image PNG rip. */
export type TextEffectId = "pop" | "glow" | "outline" | "riso3d" | "marker";

export const TEXT_EFFECT_IDS: TextEffectId[] = [
  "pop",
  "glow",
  "outline",
  "riso3d",
  "marker",
];

export function titleEffectStyle(
  fx: TextEffectId,
  ink: string,
  accent: string,
  accentB: string,
): CSSProperties {
  switch (fx) {
    /* hard riso offset — sticker slapped on paper */
    case "pop":
      return {
        color: ink,
        textShadow: `4px 4px 0 ${accent}, 9px 9px 0 ${accentB}55`,
      };
    /* soft neon halo behind solid ink */
    case "glow":
      return {
        color: ink,
        textShadow: `0 0 16px ${accent}99, 0 0 40px ${accentB}66, 3px 3px 0 ${accent}33`,
      };
    /* hollow letters with a hard accent drop — bumper-sticker energy */
    case "outline":
      return {
        color: "#FAFAFA",
        WebkitTextStroke: `2.5px ${ink}`,
        textShadow: `5px 5px 0 ${accent}`,
      };
    /* stacked misprint layers — deep riso press */
    case "riso3d":
      return {
        color: ink,
        textShadow: `3px 3px 0 ${accent}, 6px 6px 0 ${accentB}, 9px 9px 0 ${ink}22`,
      };
    /* highlighter swiped under the words */
    case "marker":
      return {
        color: ink,
        backgroundImage: `linear-gradient(transparent 56%, ${accent}59 56%)`,
        textShadow: `2px 2px 0 ${accentB}44`,
      };
    /* unknown value from an old saved spec → the default pop */
    default:
      return {
        color: ink,
        textShadow: `4px 4px 0 ${accent}, 9px 9px 0 ${accentB}55`,
      };
  }
}
