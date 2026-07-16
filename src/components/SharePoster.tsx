"use client";

import { useRef, useState } from "react";
import { toPng } from "html-to-image";
import { POSTER_FONT_URL } from "@/lib/poster-fonts";

/* the ripped SVG can't fetch the web anymore, so the poster fonts have to
 * travel inside it — pull google's css once and swap every woff2 url for a
 * data uri. cached across rips. */
let fontCssPromise: Promise<string> | null = null;

export const embeddedFontCss = () =>
  (fontCssPromise ??= (async () => {
    let css = await (await fetch(POSTER_FONT_URL)).text();
    const urls = [...css.matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1]);
    await Promise.all(
      urls.map(async (u) => {
        const blob = await (await fetch(u)).blob();
        const dataUrl = await new Promise<string>((res, rej) => {
          const r = new FileReader();
          r.onload = () => res(r.result as string);
          r.onerror = rej;
          r.readAsDataURL(blob);
        });
        css = css.replace(u, dataUrl);
      }),
    );
    return css;
  })().catch((err) => {
    fontCssPromise = null; // retry on the next rip
    throw err;
  }));

/** The invite IS the poster: rip it as a PNG for stories and group chats,
 *  beam it with the native share sheet, or just copy the link.
 *  Not a form link — a flyer you put up wherever your people are. */
export default function SharePoster({
  slug,
  inviteKey,
  title,
  children,
  holdNote,
}: {
  slug: string;
  /** private nights: the capability key every shared link must carry */
  inviteKey?: string | null;
  title: string;
  children: React.ReactNode;
  /** set while a look is only previewed — sharing waits for "keep it" */
  holdNote?: string | null;
}) {
  const posterRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [ripping, setRipping] = useState(false);
  const [storying, setStorying] = useState(false);

  const url = () =>
    `${window.location.origin}/e/${slug}${inviteKey ? `?k=${inviteKey}` : ""}`;

  /* clipboard API needs focus + https; fall back to the old-school way */
  const writeClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const makePng = async () => {
    const node = posterRef.current!;
    // fonts ride along as data uris; without them the rip falls back to system type
    let fontEmbedCSS: string | undefined;
    try {
      fontEmbedCSS = await embeddedFontCss();
    } catch {
      /* offline or blocked — rip anyway with fallback type */
    }
    // never snapshot mid-font-swap: the rip must wear the same face as the page
    try {
      await document.fonts.ready;
    } catch {
      /* older browsers — proceed */
    }
    // 2x for crisp stories; cacheBust so images re-fetch cleanly
    return toPng(node, { pixelRatio: 2, cacheBust: true, fontEmbedCSS });
  };

  const rip = async () => {
    setRipping(true);
    try {
      const dataUrl = await makePng();
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `${slug}-poster.png`;
      a.click();
    } finally {
      setRipping(false);
    }
  };

  /** 1080×1920 story card: the poster pinned to a paper wall, link below.
   *  Opens the native share sheet (instagram stories is a target on
   *  ios/android). No download fallback — "rip poster" is for that. */
  const makeStoryBlob = async () => {
    const img = new Image();
    const png = await makePng();
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = rej;
      img.src = png;
    });
    const W = 1080;
    const H = 1920;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d")!;

    // warm paper + the brand washes, so the card reads offline at a glance
    ctx.fillStyle = "#faf8f2";
    ctx.fillRect(0, 0, W, H);
    const wash = (x: number, y: number, r: number, color: string) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    };
    wash(W * 0.12, H * 0.1, 720, "rgba(246,227,156,0.75)"); // butter
    wash(W * 0.9, H * 0.85, 820, "rgba(221,235,248,0.9)"); // powder

    // the poster, hung slightly crooked with a hard ink shadow
    const pw = 940;
    ctx.save();
    ctx.translate(W / 2, H / 2 - 60);
    ctx.rotate(-0.022);
    ctx.fillStyle = "#211d17";
    ctx.fillRect(-pw / 2 + 16, -pw / 2 + 16, pw, pw);
    ctx.drawImage(img, -pw / 2, -pw / 2, pw, pw);
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#211d17";
    ctx.strokeRect(-pw / 2, -pw / 2, pw, pw);
    ctx.restore();

    // header + footer type
    ctx.textAlign = "center";
    ctx.fillStyle = "#211d17";
    ctx.font = "800 58px system-ui, sans-serif";
    ctx.fillText("offline.", W / 2, 170);
    ctx.font = "500 30px ui-monospace, monospace";
    ctx.fillStyle = "#6b6357";
    ctx.fillText("✶ the page is the poster ✶ rsvp is one tap ✶", W / 2, H - 250);
    ctx.fillStyle = "#211d17";
    const link = url().replace(/^https?:\/\//, "");
    let linkSize = 40;
    ctx.font = `700 ${linkSize}px ui-monospace, monospace`;
    while (linkSize > 20 && ctx.measureText(link).width > W - 90) {
      linkSize -= 2;
      ctx.font = `700 ${linkSize}px ui-monospace, monospace`;
    }
    ctx.fillText(link, W / 2, H - 180);

    return new Promise<Blob>((res, rej) =>
      canvas.toBlob((b) => (b ? res(b) : rej(new Error("no blob"))), "image/png"),
    );
  };

  const story = async () => {
    setStorying(true);
    try {
      const blob = await makeStoryBlob();
      const file = new File([blob], `${slug}-story.png`, { type: "image/png" });
      if (!navigator.canShare?.({ files: [file] })) return;
      try {
        await navigator.share({ files: [file] });
      } catch {
        /* sheet dismissed — that's fine, no download */
      }
    } finally {
      setStorying(false);
    }
  };

  const share = async () => {
    // best case: share the poster image itself; fallback: the link
    try {
      if (navigator.share) {
        let files: File[] | undefined;
        try {
          const blob = await (await fetch(await makePng())).blob();
          const file = new File([blob], `${slug}-poster.png`, {
            type: "image/png",
          });
          if (navigator.canShare?.({ files: [file] })) files = [file];
        } catch {
          /* image export failed — share the link alone */
        }
        await navigator.share({ title, url: url(), files });
        return;
      }
    } catch {
      /* user closed the sheet — fall through to copy */
    }
    await writeClipboard(url());
  };

  const copy = () => writeClipboard(url());

  return (
    <div className="flex flex-col gap-3">
      <div ref={posterRef}>{children}</div>
      {holdNote ? (
        <p className="text-center font-mono text-xs tracking-widest text-smoke">
          {holdNote}
        </p>
      ) : (
      /* one row, poster-width: share / rip / story / copy never stack
         apart on laptop — each button flexes to keep the line symmetric */
      <div className="flex flex-wrap items-stretch justify-center gap-2">
        <button
          onClick={share}
          className="flex-1 whitespace-nowrap border-2 border-ink bg-ink px-3 py-2.5 font-mono text-xs font-semibold tracking-wide sm:text-sm text-paper transition-colors hover:border-pink hover:bg-pink"
        >
          ✶ share →
        </button>
        <button
          onClick={rip}
          disabled={ripping}
          className="flex-1 whitespace-nowrap border-2 border-ink px-3 py-2.5 font-mono text-xs font-semibold tracking-wide sm:text-sm transition-colors hover:bg-ink hover:text-paper disabled:opacity-50"
        >
          {ripping ? "ripping…" : "rip poster ↓"}
        </button>
        <button
          onClick={story}
          disabled={storying}
          className="flex-1 whitespace-nowrap border-2 border-ink px-3 py-2.5 font-mono text-xs font-semibold tracking-wide sm:text-sm transition-colors hover:bg-ink hover:text-paper disabled:opacity-50"
        >
          {storying ? "printing…" : "ig story ↓"}
        </button>
        <button
          onClick={copy}
          className="flex-1 whitespace-nowrap border-2 border-ink bg-butter px-3 py-2.5 font-mono text-xs font-semibold tracking-wide sm:text-sm transition-colors hover:bg-paper"
        >
          {copied ? "copied ✶" : "copy link"}
        </button>
      </div>
      )}
    </div>
  );
}
