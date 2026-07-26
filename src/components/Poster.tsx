"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Logo from "@/components/Logo";
import PosterMotifLayer, {
  CollageLayer,
  FlairLayer,
  PhraseScraps,
  StickerScatter,
} from "@/components/PosterMotifs";
import {
  PAPER_TINTS,
  type FlairId,
  type PaperTintId,
  type PosterMode,
} from "@/lib/design-spec";
import { motifPhase, posterMotifs, shortVenue } from "@/lib/poster-art";
import {
  POSTER_FONT_STYLES,
  TEXT_EFFECT_IDS,
  TITLE_FONTS,
  TITLE_FONT_IDS,
  titleEffectStyle,
  type TextEffectId,
  type TitleFontId,
} from "@/lib/poster-fonts";
import { packFor } from "@/lib/stylepacks";
import GradientPoster from "./GradientPoster";
import TicketPoster from "./TicketPoster";
import StarburstPoster from "./StarburstPoster";
import DoodlePoster from "./DoodlePoster";
import EditorialPoster from "./EditorialPoster";
import Win95Poster from "./Win95Poster";
import ViewfinderPoster from "./ViewfinderPoster";
import SilhouettePoster from "./SilhouettePoster";
import ClubPoster from "./ClubPoster";
import ReceiptPoster from "./ReceiptPoster";
import {
  NewspaperPoster,
  DiscoCupPoster,
  DiscoRedPoster,
  HotlinePoster,
} from "./RetroPhotoPosters";
import {
  BrunchBluePoster,
  PlayingCardPoster,
  HandwrittenPoster,
  PicnicPoster,
  CakeSketchPoster,
  PizzaSketchPoster,
} from "./SketchPosters";
import {
  VarsityPoster,
  GroovyPoster,
  MagazinePoster,
  CoquettePoster,
  PaintedPoster,
} from "./FunTemplates";

/** Host-facing invite poster — square flyer, event info only.
 *  Structure: art SVG underneath, real HTML text layers scaled on top,
 *  grain SVG above everything. No foreignObject — Safari renders those at
 *  the wrong scale and lets text escape the poster; plain scaled HTML
 *  behaves identically everywhere (and rips to PNG cleanly). */

export interface PosterProps {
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
  /** design-spec overrides: swap the two accent inks (paper/ink never move) */
  palette?: { accent: string; accentB: string };
  /** design-spec layout variant; "auto" keeps the template's own choice */
  layoutHint?: "auto" | "centered" | "spread";
  /** design-spec title face; falls back to a seeded pick */
  titleFont?: TitleFontId;
  /** design-spec title treatment; falls back to a seeded pick */
  textEffect?: TextEffectId;
  /** design-spec sheet color; defaults to plain paper */
  paperTint?: PaperTintId;
  /** design-spec background flourish; "auto"/absent = seeded pick */
  flair?: FlairId;
  /** how the whole sheet composes — classic flyer, chaotic collage, or big type */
  posterMode?: PosterMode;
  /** ai-generated collage background — replaces the drawn scrap bed; the
   *  title, stickers and logistics still print on top */
  bgImage?: string;
  /** host photos taped into the collage — the ITZY move (max 3) */
  photos?: string[];
}

/** taped polaroid slots for 1–3 host photos, clear of the title + card */
const PHOTO_SLOTS: Record<number, { x: number; y: number; s: number; rot: number }[]> = {
  1: [{ x: 360, y: 415, s: 225, rot: -4 }],
  2: [
    { x: 225, y: 405, s: 195, rot: -6 },
    { x: 505, y: 435, s: 180, rot: 5 },
  ],
  3: [
    { x: 185, y: 395, s: 170, rot: -7 },
    { x: 430, y: 365, s: 160, rot: 4 },
    { x: 565, y: 490, s: 150, rot: -3 },
  ],
};

const PAPER = "#FAFAFA";
const INK = "#0A0A0A";
const FLASH = "#FF2D92";
/** the poster's internal coordinate system — everything is laid out at
 *  720×720 and the whole sheet scales to fit its container */
const SIZE = 720;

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

const VIBE_SPOTS = [
  { x: 360, y: 330, rot: -5, size: 42, anchor: "start" },
  { x: 360, y: 398, rot: 4, size: 34, anchor: "end" },
  { x: 360, y: 462, rot: -3, size: 36, anchor: "start" },
];

function titleFontSize(title: string) {
  const n = title.length;
  if (n > 32) return 66;
  if (n > 24) return 82;
  if (n > 16) return 100;
  return 120;
}

/** quick perceived-luminance gate → is a chip light enough to need dark text? */
function isLight(hex: string) {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = (n >> 16) & 255,
    g = (n >> 8) & 255,
    b = n & 255;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.62;
}

const RANSOM_FONTS = [
  "'Dela Gothic One', sans-serif",
  "'Bungee', cursive",
  "'Titan One', sans-serif",
  "'Rubik Mono One', monospace",
  "'Instrument Serif', serif", // the editorial flick — italic serif cut-out
  "'Unbounded', sans-serif",
];

/** Ransom-note title — every word a cut-out paper chip in a different face,
 *  ink, and tilt, like magazine letters glued to a page. THE collage look. */
function RansomTitle({
  title,
  accent,
  accentB,
  ink,
  size,
}: {
  title: string;
  accent: string;
  accentB: string;
  ink: string;
  size: number;
}) {
  const words = title.trim().split(/\s+/).filter(Boolean);
  // editorial ransom, like the refs: mostly white/cream/black chips with the
  // event's two inks as the pops — controlled, not a crayon box
  const box = [
    "#FFFFFF",
    ink,
    accent,
    "#FFF9EC",
    "#FFFFFF",
    accentB,
    ink,
    "#FFFFFF",
  ];
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "flex-start",
        alignContent: "flex-start",
        gap: "8px 10px",
        textTransform: "lowercase",
      }}
    >
      {words.map((w, i) => {
        const p = motifPhase(w, i);
        // seeded colour, but never the same as the previous word
        const bg = box[(Math.floor(motifPhase(w, i + 3) * box.length) + i) % box.length];
        const fg = isLight(bg) ? ink : "#FAFAFA";
        const rot = (p - 0.5) * 8; // ±4°
        const wordSize = Math.round(size * (0.9 + p * 0.28)); // varied heights
        const family = RANSOM_FONTS[(i * 2 + Math.floor(p * 6)) % RANSOM_FONTS.length];
        const serif = family.includes("Instrument");
        // a chip must never run off the sheet: cap the size so the word's
        // rough width (chunky display faces run ~0.95em/char) + chip padding
        // fits the 696px column
        const cap = Math.floor((696 - 44) / (Math.max(3, w.length) * 0.95));
        return (
          <span
            key={`${w}-${i}`}
            style={{
              fontFamily: family,
              // the serif chip runs italic + a touch bigger — the flick
              fontStyle: serif ? "italic" : undefined,
              fontSize: Math.min(cap, Math.round(wordSize * (serif ? 1.12 : 1))),
              lineHeight: 0.9,
              color: fg,
              background: bg,
              border: `2px solid ${ink}`,
              borderRadius: 3,
              padding: "0 10px 4px",
              transform: `rotate(${rot.toFixed(1)}deg)`,
              boxShadow: `3px 3px 0 ${ink}33`,
              display: "inline-block",
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
}

export default function Poster(p: PosterProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.53); // ~ a phone; corrected pre-paint

  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => setScale(el.clientWidth / SIZE);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pack = packFor(p.stylePack);
  const mode: PosterMode = p.posterMode ?? "classic";
  const isType = mode === "type";
  const isCollage = mode === "collage";
  // big-type mode gives the headline the whole sheet; classic/collage keep
  // it to the upper band above the art + logistics card
  const titleBandH = isType ? 470 : 270;

  // the title must never break mid-word OR clip the box: measure every word
  // in the real face, simulate the wrap, and shrink until lines fit both
  // the sheet width and the title band's height
  const [fitSize, setFitSize] = useState<number | null>(null);
  const fontIdForFit =
    p.titleFont ??
    TITLE_FONT_IDS[Math.floor(motifPhase(p.title, 7) * TITLE_FONT_IDS.length)];
  const fitFamily = TITLE_FONTS[fontIdForFit].family;
  const fitFactor = TITLE_FONTS[fontIdForFit].sizeFactor;
  useLayoutEffect(() => {
    let live = true;
    const compute = () => {
      const ctx = document.createElement("canvas").getContext("2d");
      if (!ctx) return;
      ctx.font = `100px ${fitFamily}`;
      const words = p.title.trim().split(/\s+/).filter(Boolean);
      if (words.length === 0) return;
      const w100 = words.map((word) => ctx.measureText(word).width * 1.03);
      const space100 = ctx.measureText(" ").width || 28;
      const maxW = SIZE - 24;
      const maxH = titleBandH; // the title band (maxHeight below)
      const fits = (size: number) => {
        const k = size / 100;
        let lines = 1;
        let lineW = 0;
        for (let i = 0; i < words.length; i++) {
          // the flick renders the last word at 1.06em
          const flick = words.length > 1 && i === words.length - 1 ? 1.06 : 1;
          const ww = w100[i] * k * flick;
          if (ww > maxW) return false;
          if (lineW === 0) lineW = ww;
          else if (lineW + space100 * k + ww <= maxW) lineW += space100 * k + ww;
          else {
            lines++;
            lineW = ww;
          }
        }
        return lines * size * 0.94 <= maxH;
      };
      let size = Math.round(titleFontSize(p.title) * fitFactor * (isType ? 1.9 : 1));
      // shrink to fit rather than clip — a long title going small is fine,
      // a title with its tail cut off is not
      while (size > 18 && !fits(size)) size -= 2;
      if (live) setFitSize(size);
    };
    compute();
    // remeasure once the webfont lands — fallback metrics run wider/narrower
    document.fonts?.load(`100px ${fitFamily}`).then(() => live && compute());
    return () => {
      live = false;
    };
  }, [p.title, fitFamily, fitFactor, isType, titleBandH]);

  const motifs = posterMotifs(p.title, p.vibe, p.address);
  const venue = shortVenue(p.address);
  const city = motifs.place?.label;
  const vibeWords = p.vibe
    ? p.vibe.split(",").map((w) => w.trim()).filter(Boolean).slice(0, 3)
    : [];
  const titleSize = titleFontSize(p.title);
  const pad = 12;
  const innerW = SIZE - pad * 2;
  const accent =
    p.palette?.accent ??
    (pack.inkA === INK || pack.inkA.toLowerCase() === PAPER.toLowerCase()
      ? FLASH
      : pack.inkA);
  const accentB =
    p.palette?.accentB ??
    (pack.inkB === INK || pack.inkB.toLowerCase() === PAPER.toLowerCase()
      ? "#FF6BB5"
      : pack.inkB);
  const locationLine = [venue, venue && city && venue !== city ? city : !venue ? city : null]
    .filter(Boolean)
    .join(" · ");
  const fontId =
    p.titleFont ??
    TITLE_FONT_IDS[Math.floor(motifPhase(p.title, 7) * TITLE_FONT_IDS.length)];
  const font = TITLE_FONTS[fontId];
  let effectId =
    p.textEffect ??
    TEXT_EFFECT_IDS[Math.floor(motifPhase(p.title, 8) * TEXT_EFFECT_IDS.length)];
  // engraved/distressed faces turn to mush when hollowed out
  if ((fontId === "bungeeShade" || fontId === "glitch") && effectId === "outline")
    effectId = "pop";
  // the flick: last word in italic serif — only where the contrast sings
  const titleWords = p.title.trim().split(/\s+/);
  const flick =
    titleWords.length > 1 &&
    ["dela", "unbounded", "titan", "bungee", "shrikhand"].includes(fontId);
  const flickHead = flick ? titleWords.slice(0, -1).join(" ") : p.title;
  const flickTail = flick ? titleWords[titleWords.length - 1] : null;
  const taken = p.capacity - p.spotsLeft;
  const sellingFast =
    p.spotsLeft > 0 && p.spotsLeft <= Math.max(2, Math.round(p.capacity * 0.3));
  // once the night has happened, urgency copy would be a lie
  const over = +p.startsAt < Date.now();
  const ticker = over
    ? `that's a wrap ✶ № ${taken} were inside`
    : p.spotsLeft <= 0
      ? `sold out ✶ ${taken} inside ✶ waitlist open`
      : `№ ${taken}/${p.capacity} claimed${sellingFast ? " ✶ selling fast" : ""}`;
  // collage always sits on warm cream scrapbook stock — cool tints (sky,
  // lilac) read as a washed-out screen, not a cut-and-paste page
  const COLLAGE_CREAM = "#F5ECD8";
  const sheet = isCollage
    ? COLLAGE_CREAM
    : PAPER_TINTS[p.paperTint ?? "paper"].hex;
  const FLAIR_POOL = ["rays", "checker", "halftone", "scallop", "grid", "none"] as const;
  const flair =
    !p.flair || p.flair === "auto"
      ? FLAIR_POOL[Math.floor(motifPhase(p.title, 9) * FLAIR_POOL.length)]
      : p.flair;

  /** an absolutely-positioned layer in poster coordinates */
  const layer = (x: number, y: number, w: number, h?: number) =>
    ({
      position: "absolute" as const,
      left: x,
      top: y,
      width: w,
      ...(h !== undefined ? { height: h } : {}),
    });

  /* ---- code-drawn templates — their own self-contained components ---- */
  if (mode === "gradient") return <GradientPoster {...p} />;
  if (mode === "ticket") return <TicketPoster {...p} />;
  if (mode === "starburst") return <StarburstPoster {...p} />;
  if (mode === "doodle") return <DoodlePoster {...p} />;
  if (mode === "editorial") return <EditorialPoster {...p} />;
  if (mode === "win95") return <Win95Poster {...p} />;
  if (mode === "viewfinder") return <ViewfinderPoster {...p} />;
  if (mode === "silhouette") return <SilhouettePoster {...p} />;
  if (mode === "club") return <ClubPoster {...p} />;
  if (mode === "receipt") return <ReceiptPoster {...p} />;
  if (mode === "newspaperCocktail") return <NewspaperPoster {...p} />;
  if (mode === "discoCup") return <DiscoCupPoster {...p} />;
  if (mode === "discoRed") return <DiscoRedPoster {...p} />;
  if (mode === "hotline") return <HotlinePoster {...p} />;
  if (mode === "brunchBlue") return <BrunchBluePoster {...p} />;
  if (mode === "playingCard") return <PlayingCardPoster {...p} />;
  if (mode === "handwritten") return <HandwrittenPoster {...p} />;
  if (mode === "picnic") return <PicnicPoster {...p} />;
  if (mode === "cakeSketch") return <CakeSketchPoster {...p} />;
  if (mode === "pizzaSketch") return <PizzaSketchPoster {...p} />;
  if (mode === "varsity") return <VarsityPoster {...p} />;
  if (mode === "groovy") return <GroovyPoster {...p} />;
  if (mode === "magazine") return <MagazinePoster {...p} />;
  if (mode === "coquette") return <CoquettePoster {...p} />;
  if (mode === "painted") return <PaintedPoster {...p} />;

  /* ---- big-type mode: no art, one enormous headline. the quiet flex ---- */
  if (isType) {
    return (
      <div
        ref={rootRef}
        role="img"
        aria-label={`poster for ${p.title}`}
        className="relative w-full overflow-hidden"
        style={{ aspectRatio: "1 / 1" }}
      >
        <style>{POSTER_FONT_STYLES}</style>

        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <filter id="posterGrainFine" x="0%" y="0%" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" stitchTiles="stitch" result="noise" />
              <feColorMatrix type="saturate" values="0" in="noise" />
            </filter>
            <radialGradient id="posterBloomA" cx="14%" cy="90%" r="60%">
              <stop offset="0%" stopColor={accent} stopOpacity="0.08" />
              <stop offset="100%" stopColor={accent} stopOpacity="0" />
            </radialGradient>
            <radialGradient id="posterBloomB" cx="88%" cy="10%" r="50%">
              <stop offset="0%" stopColor={accentB} stopOpacity="0.06" />
              <stop offset="100%" stopColor={accentB} stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width={SIZE} height={SIZE} fill={sheet} />
          <rect width={SIZE} height={SIZE} fill="url(#posterBloomA)" />
          <rect width={SIZE} height={SIZE} fill="url(#posterBloomB)" />
          <rect
            x="8"
            y="8"
            width={SIZE - 16}
            height={SIZE - 16}
            fill="none"
            stroke={accent}
            strokeWidth="2"
            opacity="0.5"
            rx="4"
          />
          {/* the ticker — one hairline of status down the right edge */}
          <text
            x={SIZE - 22}
            y={64}
            fill={INK}
            opacity="0.42"
            fontSize="13"
            fontFamily="'Orbitron', sans-serif"
            fontWeight="700"
            letterSpacing="3"
            transform={`rotate(90 ${SIZE - 22} 64)`}
          >
            {ticker}
          </text>
        </svg>

        <div
          className="absolute left-0 top-0 origin-top-left"
          style={{ width: SIZE, height: SIZE, transform: `scale(${scale})` }}
        >
          {/* header — city chip + logo */}
          <div
            style={{
              ...layer(pad, pad, innerW, 36),
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            {city ? (
              <span
                className="poster-type-pop"
                style={{
                  fontSize: 20,
                  color: INK,
                  background: accent,
                  padding: "3px 12px",
                  borderRadius: 999,
                  transform: "rotate(-2deg)",
                  display: "inline-block",
                  boxShadow: `3px 3px 0 ${INK}`,
                }}
              >
                ✦ {city}
              </span>
            ) : (
              <span />
            )}
            <div style={{ color: INK, lineHeight: 1 }}>
              <Logo size="poster" />
            </div>
          </div>

          {/* the headline — fills the sheet, vertically centered */}
          <div
            className="poster-type-title poster-title-live"
            style={{
              ...layer(pad, 96, innerW, 470),
              display: "flex",
              alignItems: "center",
              fontSize: fitSize ?? Math.round(titleSize * font.sizeFactor * 1.9),
              fontFamily: font.family,
              lineHeight: 0.88,
              letterSpacing: "-0.03em",
              wordBreak: "break-word",
              overflow: "hidden",
              ...titleEffectStyle(effectId, INK, accent, accentB),
            }}
          >
            <div>
              {flickTail ? (
                <>
                  {flickHead}{" "}
                  <span className="poster-title-flick" style={{ fontSize: "1.06em" }}>
                    {flickTail}
                  </span>
                </>
              ) : (
                p.title
              )}
            </div>
          </div>

          {/* the logistics — whispered at the foot, no card, oversized plain type */}
          <div
            className="poster-type-meta"
            style={{
              ...layer(pad, 584, innerW, 124),
              display: "flex",
              flexDirection: "column",
              gap: 10,
              color: INK,
              textTransform: "lowercase",
            }}
          >
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "baseline",
                gap: 12,
                fontSize: 34,
                fontWeight: 700,
                letterSpacing: "0.02em",
                lineHeight: 1,
                borderTop: `3px solid ${INK}`,
                paddingTop: 14,
              }}
            >
              <span>{fmtDate(p.startsAt)}</span>
              <span style={{ color: accent }}>{fmtTime(p.startsAt)}</span>
            </div>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "baseline",
                justifyContent: "space-between",
                gap: 10,
                fontSize: 18,
                fontWeight: 500,
                letterSpacing: "0.06em",
              }}
            >
              <span style={{ opacity: 0.85, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "62%" }}>
                {locationLine || " "}
              </span>
              <span style={{ color: accent, fontWeight: 700 }}>
                {over
                  ? `${taken} came through`
                  : p.spotsLeft > 0
                    ? `${p.spotsLeft} spots left`
                    : "sold out"}
                {p.byob ? " ✶ byob" : ""}
              </span>
            </div>
          </div>
        </div>

        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
          <rect width={SIZE} height={SIZE} filter="url(#posterGrainFine)" opacity={0.08} style={{ mixBlendMode: "multiply" }} />
        </svg>
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      role="img"
      aria-label={`poster for ${p.title}`}
      className="relative w-full overflow-hidden"
      style={{ aspectRatio: "1 / 1" }}
    >
      <style>{POSTER_FONT_STYLES}</style>

      {/* ---- the art, in SVG (scales via viewBox everywhere) ---- */}
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-full w-full" aria-hidden>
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
          {/* a whisper of ink in two corners for depth — NOT the washy glow
              it used to be. scrapbook paper reads flat, not backlit. */}
          <radialGradient id="posterBloomA" cx="12%" cy="92%" r="52%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.08" />
            <stop offset="100%" stopColor={accent} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="posterBloomB" cx="92%" cy="8%" r="44%">
            <stop offset="0%" stopColor={accentB} stopOpacity="0.07" />
            <stop offset="100%" stopColor={accentB} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="posterBloomC" cx="78%" cy="72%" r="36%">
            <stop offset="0%" stopColor={FLASH} stopOpacity="0.04" />
            <stop offset="100%" stopColor={FLASH} stopOpacity="0" />
          </radialGradient>
          {/* crayon boil — hand-drawn frames jitter between warp seeds,
              boiling-line style. doodles only; type stays crisp */}
          <filter id="crayonBoil" x="-6%" y="-6%" width="112%" height="112%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.014"
              numOctaves="2"
              seed="1"
              result="warp"
            >
              <animate
                attributeName="seed"
                values="1;7;13;19;27"
                dur="0.65s"
                repeatCount="indefinite"
                calcMode="discrete"
              />
            </feTurbulence>
            <feDisplacementMap
              in="SourceGraphic"
              in2="warp"
              scale="6"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>

        {/* light sheet — tint from the spec, pack only drives accent inks */}
        <rect width={SIZE} height={SIZE} fill={sheet} />
        {/* collage sits on RULED notebook paper — the scrapbook look starts
            with the page itself, not the things glued to it */}
        {isCollage && !p.bgImage && (
          <g aria-hidden>
            {Array.from({ length: 22 }, (_, i) => (
              <line
                key={i}
                x1="0"
                y1={64 + i * 32}
                x2={SIZE}
                y2={64 + i * 32}
                stroke="#7FA8D9"
                strokeWidth="1.5"
                opacity="0.35"
              />
            ))}
            <line x1="64" y1="0" x2="64" y2={SIZE} stroke="#E8747C" strokeWidth="2" opacity="0.4" />
          </g>
        )}
        {/* the ai background, when one was printed — full-bleed under everything */}
        {p.bgImage && (
          <image
            href={p.bgImage}
            width={SIZE}
            height={SIZE}
            preserveAspectRatio="xMidYMid slice"
          />
        )}
        <rect width={SIZE} height={SIZE} fill="url(#posterBloomA)" />
        <rect width={SIZE} height={SIZE} fill="url(#posterBloomB)" />
        <rect width={SIZE} height={SIZE} fill="url(#posterBloomC)" />

        {flair !== "none" && (
          <FlairLayer kind={flair} accent={accent} accentB={accentB} ink={INK} />
        )}

        <rect
          x="8"
          y="8"
          width={SIZE - 16}
          height={SIZE - 16}
          fill="none"
          stroke={accent}
          strokeWidth="2"
          opacity="0.45"
          rx="4"
        />

        {/* collage bed — torn scraps + tape, under the type + stickers.
            an ai background IS the collage bed, so the drawn one sits out */}
        {isCollage && !p.bgImage && (
          <CollageLayer accent={accent} accentB={accentB} ink={INK} seed={p.title} />
        )}

        {/* sticker layer — behind everything but the paper + blooms.
            collage packs the edges (dense); classic leaves one slot out */}
        <g filter="url(#crayonBoil)">
          <StickerScatter
            seed={p.title}
            accent={accent}
            accentB={accentB}
            ink={INK}
            dense={isCollage}
          />
        </g>

        {/* meme phrase cut-outs — collage only, printed by US so the text is
            crisp. they ride on top of the ai background too. */}
        {isCollage && <PhraseScraps seed={p.title} accent={accent} ink={INK} />}

        {/* host photos — taped polaroids, on top of the bed + stickers.
            real faces are the whole point of a scrapbook. */}
        {(p.photos?.length ?? 0) > 0 &&
          (PHOTO_SLOTS[Math.min(3, p.photos!.length)] ?? []).map((slot, i) => {
            const src = p.photos![i];
            if (!src) return null;
            const half = slot.s / 2;
            return (
              <g key={i} transform={`translate(${slot.x} ${slot.y}) rotate(${slot.rot})`}>
                <clipPath id={`photoclip${i}`}>
                  <rect x={-half + 8} y={-half + 8} width={slot.s - 16} height={slot.s - 16} />
                </clipPath>
                <rect x={-half + 5} y={-half + 7} width={slot.s} height={slot.s + 26} fill={INK} opacity="0.18" />
                <rect x={-half} y={-half} width={slot.s} height={slot.s + 26} fill="#FFFFFF" stroke={INK} strokeWidth="1.5" />
                <image
                  href={src}
                  x={-half + 8}
                  y={-half + 8}
                  width={slot.s - 16}
                  height={slot.s - 16}
                  preserveAspectRatio="xMidYMid slice"
                  clipPath={`url(#photoclip${i})`}
                />
                <rect
                  x={-34}
                  y={-half - 12}
                  width={68}
                  height={22}
                  fill={i % 2 ? accentB : accent}
                  opacity="0.65"
                  transform={`rotate(${i % 2 ? 3 : -3})`}
                />
              </g>
            );
          })}

        {/* the ticker — quiet status running down the right edge, clear of
            the city chip and the logo */}
        <text
          x={SIZE - 22}
          y={72}
          fill={INK}
          opacity="0.5"
          fontSize="13"
          fontFamily="'Orbitron', sans-serif"
          fontWeight="700"
          letterSpacing="3"
          transform={`rotate(90 ${SIZE - 22} 72)`}
        >
          {ticker}
        </text>

        {/* graphics filling the middle — centered when no vibe words,
            spread to corners when vibe text takes the center;
            the design spec's layout hint overrides either way */}
        <g filter="url(#crayonBoil)">
          {(p.layoutHint === "spread" ||
            (p.layoutHint !== "centered" && vibeWords.length > 0)) ? (
            <PosterMotifLayer
              themes={motifs.themes}
              place={motifs.place}
              accent={accent}
              ink={INK}
              seed={p.title}
              spread
            />
          ) : (
            <PosterMotifLayer
              themes={motifs.themes}
              place={motifs.place}
              accent={accent}
              ink={INK}
              seed={p.title}
              cx={360}
              cy={400}
              scale={1.5}
            />
          )}
        </g>

        {/* vibe words — big, stacked through the middle. collage is already
            packed with scraps + stickers, so this outline text just clutters
            it; the ransom title carries the vibe there instead */}
        {!isCollage && vibeWords.map((word, i) => {
          const spot = VIBE_SPOTS[i] ?? VIBE_SPOTS[0];
          return (
            <text
              key={word}
              x={spot.x}
              y={spot.y}
              fill={accent}
              fontSize={spot.size}
              fontFamily="'Monoton', cursive"
              opacity={0.92}
              textAnchor="middle"
              transform={`rotate(${spot.rot} ${spot.x} ${spot.y})`}
              style={{ textTransform: "lowercase" }}
            >
              {word}
            </text>
          );
        })}
      </svg>

      {/* ---- the words, in real HTML — one scaled 720×720 layer ---- */}
      <div
        className="absolute left-0 top-0 origin-top-left"
        style={{ width: SIZE, height: SIZE, transform: `scale(${scale})` }}
      >
        {/* header — city chip + logo */}
        <div
          style={{
            ...layer(pad, pad, innerW, 36),
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          {city ? (
            <span
              className="poster-type-pop"
              style={{
                fontSize: 22,
                color: INK,
                background: accent,
                padding: "3px 12px",
                borderRadius: 999,
                transform: "rotate(-2deg)",
                display: "inline-block",
                boxShadow: `3px 3px 0 ${INK}`,
              }}
            >
              ✦ {city}
            </span>
          ) : (
            <span />
          )}
          <div style={{ color: INK, lineHeight: 1, transform: "scale(1.08)", transformOrigin: "top right" }}>
            <Logo size="poster" />
          </div>
        </div>

        {/* title — dominant, fills upper canvas. collage glues it up as
            ransom cut-out chips; every other mode keeps the single face. */}
        {isCollage ? (
          <div
            className="poster-type-title"
            style={{
              ...layer(pad, 70, innerW),
              maxHeight: 288,
              overflow: "hidden",
            }}
          >
            <RansomTitle
              title={p.title}
              accent={accent}
              accentB={accentB}
              ink={INK}
              size={Math.round((fitSize ?? Math.round(titleSize * font.sizeFactor)) * 0.9)}
            />
          </div>
        ) : (
          <div
            className="poster-type-title poster-title-live"
            style={{
              ...layer(pad, 70, innerW),
              fontSize: fitSize ?? Math.round(titleSize * font.sizeFactor),
              fontFamily: font.family,
              lineHeight: 0.92,
              letterSpacing: "-0.02em",
              wordBreak: "break-word",
              maxHeight: 270,
              overflow: "hidden",
              ...titleEffectStyle(effectId, INK, accent, accentB),
            }}
          >
            {flickTail ? (
              <>
                {flickHead}{" "}
                <span className="poster-title-flick" style={{ fontSize: "1.06em" }}>
                  {flickTail}
                </span>
              </>
            ) : (
              p.title
            )}
          </div>
        )}

        {/* logistics — grouped, large type. collage tilts it like a taped-down
            index card and slaps a strip of washi tape across the top */}
        <div
          className="poster-type-meta"
          style={{
            // collage: a small taped index card low on the page, sized to its
            // text (no big empty box) so the scrapbook fills the rest.
            // classic: the full logistics panel.
            ...(isCollage
              ? layer(pad + 40, 600, innerW - 80)
              : layer(pad, 512, innerW, 196)),
            border: `2px solid ${INK}`,
            background: "#FFFFFF",
            borderRadius: 8,
            padding: isCollage ? "10px 14px" : "12px 14px",
            boxShadow: `5px 5px 0 ${accent}`,
            display: "flex",
            flexDirection: "column",
            gap: 8,
            color: INK,
            boxSizing: "border-box",
            ...(isCollage ? { transform: "rotate(-1.4deg)" } : {}),
          }}
        >
          {isCollage && (
            <span
              aria-hidden
              style={{
                position: "absolute",
                left: "50%",
                top: -14,
                width: 128,
                height: 28,
                marginLeft: -64,
                background: accentB,
                opacity: 0.6,
                transform: "rotate(2.5deg)",
                boxShadow: `0 1px 0 ${INK}22`,
              }}
            />
          )}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "baseline",
              gap: 8,
              fontSize: 19,
              fontWeight: 700,
              letterSpacing: "0.05em",
              textTransform: "lowercase",
              lineHeight: 1.1,
            }}
          >
            <span>{fmtDate(p.startsAt)}</span>
            <span style={{ color: accent, fontWeight: 500 }}>·</span>
            <span style={{ color: accent }}>{fmtTime(p.startsAt)}</span>
          </div>

          {locationLine ? (
            <div
              style={{
                fontSize: 16,
                fontWeight: 500,
                letterSpacing: "0.08em",
                textTransform: "lowercase",
                opacity: 0.9,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                lineHeight: 1.2,
              }}
            >
              {locationLine}
            </div>
          ) : null}

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              borderTop: `1px solid ${INK}22`,
              paddingTop: 8,
              // collage's card hugs its text; only the tall classic panel
              // needs the spacer that pins this row to the bottom
              marginTop: isCollage ? 0 : "auto",
              fontSize: 15,
              fontWeight: 700,
              letterSpacing: "0.12em",
              textTransform: "lowercase",
            }}
          >
            <span style={{ color: over || p.spotsLeft > 0 ? INK : accent }}>
              {over
                ? `${taken} came through`
                : p.spotsLeft > 0
                  ? `${p.spotsLeft} spots left`
                  : "sold out"}
            </span>
            {p.byob ? (
              <span
                className="poster-type-vibe"
                style={{
                  fontSize: 18,
                  color: accent,
                  border: `2px dashed ${accent}`,
                  borderRadius: 6,
                  padding: "1px 10px",
                  transform: "rotate(-1deg)",
                }}
              >
                byob
              </span>
            ) : (
              <span style={{ opacity: 0.5, fontSize: 14 }}>
                {p.capacity - p.spotsLeft}/{p.capacity} in
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ---- grain on top of everything, ink included ---- */}
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden
      >
        <rect
          width={SIZE}
          height={SIZE}
          filter="url(#posterGrainCoarse)"
          opacity={0.06}
          style={{ mixBlendMode: "multiply" }}
        />
        <rect
          width={SIZE}
          height={SIZE}
          filter="url(#posterGrainFine)"
          opacity={0.1}
          style={{ mixBlendMode: "multiply" }}
        />
      </svg>
    </div>
  );
}
