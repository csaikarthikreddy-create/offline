"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toBlob } from "html-to-image";
import Poster from "./Poster";
import SharePoster, { embeddedFontCss } from "./SharePoster";
import {
  type FlairId,
  type PaperTintId,
  type PosterMode,
} from "@/lib/design-spec";
import { type TextEffectId, type TitleFontId } from "@/lib/poster-fonts";
import { posterAddressAction, applyVibeAction } from "@/app/actions";
import {
  VIBES,
  VIBE_IDS,
  resolveVibeId,
  vibeShortlist,
  type VibeId,
} from "@/lib/vibes";
import ErrorStamp from "./ErrorStamp";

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
  customPoster,
  collagePhotos = [],
  addressOnPoster,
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
    posterMode?: PosterMode;
    /** ai collage background url, when one has been printed */
    bgImage?: string;
  };
  /** host hung their own artwork — it replaces the drawn poster everywhere */
  customPoster?: boolean;
  /** host photos taped into the collage (urls, max 3) */
  collagePhotos?: string[];
  /** host opted to print the address on the public flyer */
  addressOnPoster?: boolean;
}) {
  const router = useRouter();
  const captureRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [showAllVibes, setShowAllVibes] = useState(false);
  const [hasCustom, setHasCustom] = useState(!!customPoster);

  // which vibe is on the poster right now → lead the picker with its family
  const currentVibe = resolveVibeId(spec.posterMode, spec.palette?.accent);
  const shownVibes = showAllVibes ? VIBE_IDS : vibeShortlist(currentVibe);
  const [customV, setCustomV] = useState(0); // cache-buster after an upload

  // whenever the SAVED look is on screen, capture it once so link previews
  // (whatsapp, imessage) show this exact poster — not an approximation.
  // keyed on the whole poster, so title/address edits re-capture too.
  const specKey = JSON.stringify([spec, poster]);
  useEffect(() => {
    // an uploaded poster IS the link preview — nothing to capture over it
    if (!isHost || hasCustom) return;
    const t = setTimeout(async () => {
      const node = captureRef.current;
      if (!node) return;
      try {
        // a capture with the wrong face is worse than no capture: the drawn
        // og template at least uses the right title font. skip unless the
        // webfonts are embeddable AND finished loading on the page.
        const fontEmbedCSS = await embeddedFontCss().catch(() => null);
        if (!fontEmbedCSS) return;
        await document.fonts.ready;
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
  }, [isHost, specKey, slug, hasCustom]);

  /** cover-crop the host's image to a square jpeg client-side, so what we
   *  store always matches the poster's frame and stays small */
  const uploadPoster = async (file: File) => {
    setBusy("upload");
    setError(null);
    try {
      const objUrl = URL.createObjectURL(file);
      const img = new Image();
      await new Promise<void>((res, rej) => {
        img.onload = () => res();
        img.onerror = () => rej(new Error("couldn't read that image"));
        img.src = objUrl;
      });
      URL.revokeObjectURL(objUrl);
      const S = 1080;
      const canvas = document.createElement("canvas");
      canvas.width = S;
      canvas.height = S;
      const c = canvas.getContext("2d")!;
      const k = Math.max(S / img.naturalWidth, S / img.naturalHeight);
      const dw = img.naturalWidth * k;
      const dh = img.naturalHeight * k;
      c.drawImage(img, (S - dw) / 2, (S - dh) / 2, dw, dh);
      const blob = await new Promise<Blob>((res, rej) =>
        canvas.toBlob(
          (b) => (b ? res(b) : rej(new Error("couldn't process that image"))),
          "image/jpeg",
          0.85,
        ),
      );
      const r = await fetch(`/api/events/${slug}/poster`, {
        method: "POST",
        headers: { "content-type": "image/jpeg" },
        body: blob,
      });
      if (!r.ok)
        throw new Error((await r.json()).error ?? "upload failed");
      setHasCustom(true);
      setCustomV(Date.now());
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const removePoster = async () => {
    setBusy("unhang");
    setError(null);
    const r = await fetch(`/api/events/${slug}/poster`, { method: "DELETE" });
    setBusy(null);
    if (!r.ok) return setError("couldn't take it down — try again");
    setHasCustom(false);
    router.refresh();
  };

  /** apply a vibe = the whole poster in one tap. one vibe → one template.
   *  the background (when the ai flag is on) prints async, so we poll a few
   *  times to swap it in when it lands. */
  const applyVibe = async (id: VibeId, key: string) => {
    setBusy(key);
    setError(null);
    const res = await applyVibeAction(slug, id);
    setBusy(null);
    if (!res.ok) return setError(res.error);
    router.refresh();
    let tries = 0;
    const tick = setInterval(() => {
      router.refresh();
      if (++tries >= 8) clearInterval(tick);
    }, 6000);
  };

  const chip = (active: boolean, key: string) =>
    `border-2 px-2.5 py-1.5 font-mono text-[10px] transition-transform active:scale-95 ${
      active ? "border-ink bg-butter/60" : "border-ink/30 hover:border-ink"
    } ${busy === key ? "animate-pulse" : ""}`;

  return (
    <div className="flex flex-col gap-6">
      <SharePoster slug={slug} inviteKey={inviteKey} title={poster.title}>
        <div ref={captureRef} className="mx-auto w-full max-w-sm lg:max-w-none">
          {hasCustom ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/api/poster-card/${slug}${customV ? `?v=${customV}` : ""}`}
              alt={`poster for ${poster.title}`}
              className="aspect-square w-full border-2 border-ink object-cover"
            />
          ) : (
            <Poster
              title={poster.title}
              startsAt={new Date(poster.startsAt)}
              stylePack={poster.stylePack}
              vibe={poster.vibe}
              address={poster.address}
              byob={poster.byob}
              spotsLeft={poster.spotsLeft}
              capacity={poster.capacity}
              palette={spec.palette ?? undefined}
              layoutHint={spec.layout}
              titleFont={spec.titleFont}
              textEffect={spec.textEffect}
              paperTint={spec.paperTint}
              flair={spec.flair}
              posterMode={spec.posterMode}
              bgImage={spec.bgImage}
              photos={collagePhotos}
            />
          )}
        </div>
      </SharePoster>

      {isHost && (
        /* backstage ✶ dashed tray so host controls never read as guest ui */
        <section className="flex flex-col gap-3 border-2 border-dashed border-ink/40 bg-paper/50 p-3">
          <p className="font-mono text-[10px] tracking-[0.3em] text-smoke">
            ✶ host tools — only you see this
          </p>

          {/* VIBE — the one control. one vibe = one matching template + palette.
              the event's name already picks a fitting one automatically. */}
          <div>
            <div className="mb-1.5 flex items-baseline justify-between gap-2">
              <p className="font-mono text-[10px] text-smoke">
                the vibe ✶ {showAllVibes ? "all templates" : "more like yours"}
              </p>
              <button
                onClick={() => setShowAllVibes((s) => !s)}
                className="font-mono text-[10px] text-flash underline decoration-dotted underline-offset-2"
              >
                {showAllVibes ? "show fewer ▴" : `see all ${VIBE_IDS.length} ▾`}
              </button>
            </div>
            <div className={`flex flex-wrap gap-2 ${showAllVibes ? "max-h-56 overflow-y-auto" : ""}`}>
              {shownVibes.map((id) => {
                const active = id === currentVibe;
                return (
                  <button
                    key={id}
                    onClick={() => applyVibe(id, `vibe:${id}`)}
                    disabled={busy !== null}
                    title={VIBES[id].hint}
                    className={`${chip(active, `vibe:${id}`)} inline-flex items-center gap-1.5`}
                  >
                    <span
                      aria-hidden
                      className="inline-block h-2.5 w-2.5 rounded-full border border-ink/30"
                      style={{ background: VIBES[id].accent }}
                    />
                    {VIBES[id].label}
                  </button>
                );
              })}
            </div>
            <p className="mt-1 font-quote text-[11px] italic text-smoke">
              one tap = a whole poster ✶ each vibe is its own template, font + colours
            </p>
          </div>

          {/* PICS — up to 2, dropped into whatever photo slot the vibe's
              template has (a polaroid, an LCD, a magazine plate…) */}
          <div>
            <p className="mb-1.5 font-mono text-[10px] text-smoke">
              pics <span className="normal-case">(up to 2 — matched to your vibe)</span>
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {collagePhotos.map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={i}
                  src={src}
                  alt=""
                  className="h-12 w-12 rotate-2 border-2 border-ink object-cover"
                />
              ))}
              {collagePhotos.length < 2 && (
                <label className={`${chip(false, "pic")} cursor-pointer`}>
                  {busy === "pic" ? "adding…" : "＋ add a photo"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    disabled={busy !== null}
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (!f) return;
                      setBusy("pic");
                      setError(null);
                      try {
                        const objUrl = URL.createObjectURL(f);
                        const img = new Image();
                        await new Promise<void>((res, rej) => {
                          img.onload = () => res();
                          img.onerror = () => rej(new Error("couldn't read that image"));
                          img.src = objUrl;
                        });
                        URL.revokeObjectURL(objUrl);
                        const S = 720;
                        const canvas = document.createElement("canvas");
                        canvas.width = S;
                        canvas.height = S;
                        const c = canvas.getContext("2d")!;
                        const k = Math.max(S / img.naturalWidth, S / img.naturalHeight);
                        c.drawImage(
                          img,
                          (S - img.naturalWidth * k) / 2,
                          (S - img.naturalHeight * k) / 2,
                          img.naturalWidth * k,
                          img.naturalHeight * k,
                        );
                        const blob = await new Promise<Blob>((res, rej) =>
                          canvas.toBlob((b) => (b ? res(b) : rej(new Error("crop failed"))), "image/jpeg", 0.85),
                        );
                        const r = await fetch(`/api/events/${slug}/photos`, {
                          method: "POST",
                          headers: { "content-type": "image/jpeg" },
                          body: blob,
                        });
                        if (!r.ok) throw new Error((await r.json()).error ?? "upload failed");
                        router.refresh();
                      } catch (err) {
                        setError((err as Error).message);
                      } finally {
                        setBusy(null);
                      }
                    }}
                  />
                </label>
              )}
              {collagePhotos.length > 0 && (
                <button
                  onClick={async () => {
                    setBusy("unpic");
                    const r = await fetch(`/api/events/${slug}/photos`, { method: "DELETE" });
                    setBusy(null);
                    if (!r.ok) return setError("couldn't remove them");
                    router.refresh();
                  }}
                  disabled={busy !== null}
                  className={chip(false, "unpic")}
                >
                  remove
                </button>
              )}
            </div>
            <p className="mt-1 font-quote text-[11px] italic text-smoke">
              your real photos land in the vibe's frame — the itzy-poster move
            </p>
          </div>

          {/* toolbar: surprise me (random vibe) · more · edit the night */}
          <div className="flex flex-wrap items-stretch gap-2">
            <button
              onClick={() => applyVibe(VIBE_IDS[Math.floor(Math.random() * VIBE_IDS.length)], "surprise")}
              disabled={busy !== null}
              className={`flex-1 whitespace-nowrap border-2 border-ink bg-butter px-2 py-2.5 font-mono text-xs font-semibold tracking-wide transition-colors hover:bg-ink hover:text-paper sm:px-4 sm:text-sm ${busy === "surprise" ? "animate-pulse" : ""}`}
            >
              ↻ surprise me
            </button>
            <button
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              className={`flex-1 whitespace-nowrap border-2 px-2 py-2.5 font-mono text-xs font-semibold tracking-wide transition-colors hover:bg-ink hover:text-paper sm:px-4 sm:text-sm ${open ? "border-ink bg-ink text-paper" : "border-ink"}`}
            >
              ✎ more {open ? "▴" : "▾"}
            </button>
            {editSlot}
          </div>

          {open && (
            <div className="flex flex-col gap-3 border-l-2 border-ink/30 pl-3">
              <div>
                <p className="mb-1.5 font-mono text-[10px] text-smoke">address on the poster</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={async () => {
                      setBusy("addr:off");
                      setError(null);
                      const res = await posterAddressAction(slug, false);
                      setBusy(null);
                      if (!res.ok) return setError(res.error);
                      router.refresh();
                    }}
                    disabled={busy !== null}
                    className={chip(!addressOnPoster, "addr:off")}
                  >
                    ticket only
                  </button>
                  <button
                    onClick={async () => {
                      setBusy("addr:on");
                      setError(null);
                      const res = await posterAddressAction(slug, true);
                      setBusy(null);
                      if (!res.ok) return setError(res.error);
                      router.refresh();
                    }}
                    disabled={busy !== null}
                    className={chip(!!addressOnPoster, "addr:on")}
                  >
                    print it
                  </button>
                </div>
                <p className="mt-1 font-quote text-[11px] italic text-smoke">
                  ticket only = unlocks with a yes ✶ print it = on the public poster
                </p>
              </div>
              <div>
                <p className="mb-1.5 font-mono text-[10px] text-smoke">your own poster</p>
                <div className="flex flex-wrap items-center gap-2">
                  <label className={`${chip(hasCustom, "upload")} cursor-pointer`}>
                    {busy === "upload" ? "hanging…" : hasCustom ? "swap the upload" : "upload an image"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      disabled={busy !== null}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadPoster(f);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  {hasCustom && (
                    <button onClick={removePoster} disabled={busy !== null} className={chip(false, "unhang")}>
                      back to the template
                    </button>
                  )}
                </div>
                <p className="mt-1 font-quote text-[11px] italic text-smoke">
                  square-cropped ✶ overrides the template as the invite + link preview
                </p>
              </div>
              <button
                onClick={() => {
                  setOpen(false);
                  router.refresh();
                }}
                disabled={busy !== null}
                className="mt-1 w-full whitespace-nowrap border-2 border-ink bg-butter px-4 py-2.5 font-mono text-xs font-semibold tracking-wide transition-colors hover:bg-ink hover:text-paper sm:text-sm"
              >
                ✓ save &amp; close
              </button>
            </div>
          )}

          <ErrorStamp>{error}</ErrorStamp>
        </section>
      )}
    </div>
  );
}
