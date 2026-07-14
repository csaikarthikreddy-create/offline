"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Logo from "@/components/Logo";
import PosterMotifLayer, { FlairLayer, StickerScatter } from "@/components/PosterMotifs";
import { PAPER_TINTS, type FlairId, type PaperTintId } from "@/lib/design-spec";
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

/** Host-facing invite poster — square flyer, event info only.
 *  Structure: art SVG underneath, real HTML text layers scaled on top,
 *  grain SVG above everything. No foreignObject — Safari renders those at
 *  the wrong scale and lets text escape the poster; plain scaled HTML
 *  behaves identically everywhere (and rips to PNG cleanly). */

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
}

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
      const maxH = 270; // the title band (maxHeight below)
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
      let size = Math.round(titleFontSize(p.title) * fitFactor);
      while (size > 28 && !fits(size)) size -= 2;
      if (live) setFitSize(size);
    };
    compute();
    // remeasure once the webfont lands — fallback metrics run wider/narrower
    document.fonts?.load(`100px ${fitFamily}`).then(() => live && compute());
    return () => {
      live = false;
    };
  }, [p.title, fitFamily, fitFactor]);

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
  const sheet = PAPER_TINTS[p.paperTint ?? "paper"].hex;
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
          <radialGradient id="posterBloomA" cx="12%" cy="92%" r="52%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.22" />
            <stop offset="100%" stopColor={accent} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="posterBloomB" cx="92%" cy="8%" r="44%">
            <stop offset="0%" stopColor={accentB} stopOpacity="0.18" />
            <stop offset="100%" stopColor={accentB} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="posterBloomC" cx="78%" cy="72%" r="36%">
            <stop offset="0%" stopColor={FLASH} stopOpacity="0.1" />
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

        {/* sticker layer — behind everything but the paper + blooms */}
        <g filter="url(#crayonBoil)">
          <StickerScatter seed={p.title} accent={accent} accentB={accentB} ink={INK} />
        </g>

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

        {/* vibe words — big, stacked through the middle */}
        {vibeWords.map((word, i) => {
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

        {/* title — dominant, fills upper canvas */}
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

        {/* logistics — grouped, large type */}
        <div
          className="poster-type-meta"
          style={{
            ...layer(pad, 512, innerW, 196),
            border: `2px solid ${INK}`,
            background: "#FFFFFF",
            borderRadius: 8,
            padding: "12px 14px",
            boxShadow: `5px 5px 0 ${accent}`,
            display: "flex",
            flexDirection: "column",
            gap: 8,
            color: INK,
            boxSizing: "border-box",
          }}
        >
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
              marginTop: "auto",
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
