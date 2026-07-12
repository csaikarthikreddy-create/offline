"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Poster from "./Poster";
import SharePoster from "./SharePoster";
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
  poster,
  spec,
}: {
  slug: string;
  isHost: boolean;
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
  const [preview, setPreview] = useState<LookRoll | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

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
      <SharePoster slug={slug} title={poster.title}>
        <div className="mx-auto w-full max-w-sm">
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
        <section className="flex flex-col gap-3">
          {preview ? (
            /* previewing — nothing is saved until "keep it" */
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => commit("keep", preview)}
                disabled={busy !== null}
                className={`border-2 border-ink bg-butter px-4 py-2 font-mono text-xs tracking-wide transition-colors hover:bg-ink hover:text-paper ${
                  busy === "keep" ? "animate-pulse" : ""
                }`}
              >
                ✓ keep it
              </button>
              <button
                onClick={() => setPreview(rollLook())}
                disabled={busy !== null}
                className="border-2 border-ink px-4 py-2 font-mono text-xs tracking-wide transition-colors hover:bg-ink hover:text-paper"
              >
                ↻ roll again
              </button>
              <button
                onClick={() => setPreview(null)}
                disabled={busy !== null}
                className="border-2 border-ink/40 px-4 py-2 font-mono text-xs tracking-wide text-smoke transition-colors hover:border-ink hover:text-ink"
              >
                ✕ never mind
              </button>
              <span className="font-mono text-[10px] tracking-widest text-smoke">
                just a preview
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-4">
              <button
                onClick={() => setPreview(rollLook())}
                disabled={busy !== null}
                className="border-2 border-ink bg-butter px-4 py-2 font-mono text-xs tracking-wide transition-colors hover:bg-ink hover:text-paper"
              >
                ↻ shuffle the look
              </button>
              <button
                onClick={() => setOpen((o) => !o)}
                className="cta-underline font-mono text-[10px] tracking-widest text-smoke"
                aria-expanded={open}
              >
                fine-tune {open ? "▴" : "▾"}
              </button>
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
