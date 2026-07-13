"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toBlob } from "html-to-image";
import Poster from "./Poster";
import SharePoster, { embeddedFontCss } from "./SharePoster";
import {
  rollLook,
  FLAIR_IDS,
  type FlairId,
  type LookRoll,
  type PaperTintId,
} from "@/lib/design-spec";
import {
  TEXT_EFFECT_IDS,
  TITLE_FONTS,
  TITLE_FONT_IDS,
  type TextEffectId,
  type TitleFontId,
} from "@/lib/poster-fonts";
import { restyleAction } from "@/app/actions";
import type { RestylePatch } from "@/lib/services";

/** The poster + its restyle controls, in one client island so the host can
 *  PREVIEW a shuffle before it commits: roll client-side (instant, free),
 *  then keep / roll again / never mind. Fine-tune stays commit-on-tap. */
export default function PosterPanel({
  slug,
  isHost,
  inviteKey,
  editSlot,
  poster,
  spec,
}: {
  slug: string;
  isHost: boolean;
  /** private nights only — rides along on every shared link (?k=) */
  inviteKey?: string | null;
  /** the host's "edit the night" control — rendered in the same toolbar row */
  editSlot?: React.ReactNode;
  poster: {
    title: string;
    startsAt: string; // ISO
    stylePack: string;
    vibe: string;
    address?: string;
    byob: boolean;
    spotsLeft: number;
    capacity: number;
  };
  spec: {
    palette: { accent: string; accentB: string } | null;
    layout?: "auto" | "centered" | "spread";
    titleFont?: TitleFontId;
    textEffect?: TextEffectId;
    paperTint?: PaperTintId;
    flair?: FlairId;
  };
}) {
  const router = useRouter();
  const captureRef = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState<LookRoll | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  // whenever the SAVED look is on screen, capture it once so link previews
  // (whatsapp, imessage) show this exact poster — not an approximation
  const specKey = JSON.stringify(spec);
  useEffect(() => {
    if (!isHost || preview) return;
    const t = setTimeout(async () => {
      const node = captureRef.current;
      if (!node) return;
      try {
        const fontEmbedCSS = await embeddedFontCss().catch(() => undefined);
        const blob = await toBlob(node, {
          pixelRatio: Math.min(2.2, 720 / node.clientWidth),
          fontEmbedCSS,
        });
        if (!blob) return;
        const res = await fetch(`/api/poster-card/${slug}`, {
          method: "POST",
          headers: { "content-type": "image/png" },
          body: blob,
        });
        if (!res.ok) console.warn("[poster-card] upload failed", res.status);
      } catch (err) {
        // capture is best-effort — the drawn og template still exists
        console.warn("[poster-card] capture failed", err);
      }
    }, 2500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHost, preview, specKey, slug]);

  const commit = async (key: string, patch: RestylePatch) => {
    setBusy(key);
    setError(null);
    const res = await restyleAction(slug, patch);
    setBusy(null);
    if (!res.ok) return setError(res.error);
    setPreview(null);
    router.refresh();
  };

  const chip = (active: boolean, key: string) =>
    `border-2 px-2.5 py-1.5 font-mono text-[10px] transition-transform active:scale-95 ${
      active ? "border-ink bg-butter/60" : "border-ink/30 hover:border-ink"
    } ${busy === key ? "animate-pulse" : ""}`;

  const FLAIR_LABELS: Record<FlairId, string> = {
    auto: "dealer's choice",
    rays: "☀ rays",
    checker: "▚ checker",
    halftone: "⣿ halftone",
    scallop: "◠ scallop",
    grid: "▦ grid",
    none: "quiet",
  };

  return (
    <div className="flex flex-col gap-6">
      <SharePoster
        slug={slug}
        inviteKey={inviteKey}
        title={poster.title}
        holdNote={preview ? "✶ keep the look to share it — this one's just a preview" : null}
      >
        <div ref={captureRef} className="mx-auto w-full max-w-sm lg:max-w-none">
          <Poster
            title={poster.title}
            startsAt={new Date(poster.startsAt)}
            stylePack={poster.stylePack}
            vibe={poster.vibe}
            address={poster.address}
            byob={poster.byob}
            spotsLeft={poster.spotsLeft}
            capacity={poster.capacity}
            palette={
              preview
                ? { accent: preview.accent, accentB: preview.accentB }
                : spec.palette ?? undefined
            }
            layoutHint={spec.layout}
            titleFont={preview?.titleFont ?? spec.titleFont}
            textEffect={preview?.textEffect ?? spec.textEffect}
            paperTint={preview?.paperTint ?? spec.paperTint}
            flair={preview?.flair ?? spec.flair}
          />
        </div>
      </SharePoster>

      {isHost && (
        /* backstage ✶ dashed tray so host controls never read as guest ui */
        <section className="flex flex-col gap-3 border-2 border-dashed border-ink/40 bg-paper/50 p-3">
          <p className="font-mono text-[9px] tracking-[0.3em] text-smoke">
            ✶ host tools — only you see this
          </p>
          {preview ? (
            /* previewing — one row; the hold note above already says
               "just a preview", so no trailing label to wrap the line */
            <div className="flex flex-wrap items-stretch gap-2">
              <button
                onClick={() => commit("keep", preview)}
                disabled={busy !== null}
                className={`flex-1 whitespace-nowrap border-2 border-ink bg-butter px-2 py-2 font-mono text-[10px] tracking-wide transition-colors hover:bg-ink hover:text-paper sm:px-3 sm:text-xs ${
                  busy === "keep" ? "animate-pulse" : ""
                }`}
              >
                ✓ keep it
              </button>
              <button
                onClick={() => setPreview(rollLook())}
                disabled={busy !== null}
                className="flex-1 whitespace-nowrap border-2 border-ink px-2 py-2 font-mono text-[10px] tracking-wide transition-colors hover:bg-ink hover:text-paper sm:px-3 sm:text-xs"
              >
                ↻ roll again
              </button>
              <button
                onClick={() => setPreview(null)}
                disabled={busy !== null}
                className="flex-1 whitespace-nowrap border-2 border-ink/40 px-2 py-2 font-mono text-[10px] tracking-wide text-smoke transition-colors hover:border-ink hover:text-ink sm:px-3 sm:text-xs"
              >
                ✕ never mind
              </button>
            </div>
          ) : (
            /* the host toolbar ✶ ONE row at every width — short labels,
               buttons flex to share the line instead of wrapping */
            <div className="flex flex-wrap items-stretch gap-2">
              <button
                onClick={() => setPreview(rollLook())}
                disabled={busy !== null}
                className="flex-1 whitespace-nowrap border-2 border-ink bg-butter px-2 py-2 font-mono text-[10px] tracking-wide transition-colors hover:bg-ink hover:text-paper sm:px-3 sm:text-xs"
              >
                ↻ shuffle
              </button>
              <button
                onClick={() => setOpen((o) => !o)}
                aria-expanded={open}
                className={`flex-1 whitespace-nowrap border-2 px-2 py-2 font-mono text-[10px] tracking-wide transition-colors hover:bg-ink hover:text-paper sm:px-3 sm:text-xs ${
                  open ? "border-ink bg-ink text-paper" : "border-ink"
                }`}
              >
                ✎ fine-tune {open ? "▴" : "▾"}
              </button>
              {editSlot}
            </div>
          )}

          {open && !preview && (
            <div className="flex flex-col gap-3 border-l-2 border-ink/30 pl-3">
              <div>
                <p className="mb-1.5 font-mono text-[10px] text-smoke">type</p>
                <div className="flex flex-wrap gap-2">
                  {TITLE_FONT_IDS.map((id) => (
                    <button
                      key={id}
                      onClick={() => commit(`font:${id}`, { titleFont: id })}
                      disabled={busy !== null}
                      className={chip(id === spec.titleFont, `font:${id}`)}
                    >
                      {TITLE_FONTS[id].label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1.5 font-mono text-[10px] text-smoke">title effect</p>
                <div className="flex flex-wrap gap-2">
                  {TEXT_EFFECT_IDS.map((id) => (
                    <button
                      key={id}
                      onClick={() => commit(`fx:${id}`, { textEffect: id })}
                      disabled={busy !== null}
                      className={chip(id === spec.textEffect, `fx:${id}`)}
                    >
                      {id}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1.5 font-mono text-[10px] text-smoke">flair</p>
                <div className="flex flex-wrap gap-2">
                  {FLAIR_IDS.map((id) => (
                    <button
                      key={id}
                      onClick={() => commit(`flair:${id}`, { flair: id })}
                      disabled={busy !== null}
                      className={chip(id === (spec.flair ?? "auto"), `flair:${id}`)}
                    >
                      {FLAIR_LABELS[id]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {error && <p className="text-sm text-vermilion">{error}</p>}
        </section>
      )}
    </div>
  );
}
