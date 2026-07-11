"use client";

import { useRef, useState } from "react";
import { toPng } from "html-to-image";

/** The invite IS the poster: rip it as a PNG for stories and group chats,
 *  beam it with the native share sheet, or just copy the link.
 *  Not a form link — a flyer you put up wherever your people are. */
export default function SharePoster({
  slug,
  title,
  children,
}: {
  slug: string;
  title: string;
  children: React.ReactNode;
}) {
  const posterRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [ripping, setRipping] = useState(false);

  const url = () => `${window.location.origin}/e/${slug}`;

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
    // 2x for crisp stories; cacheBust so fonts/images re-fetch cleanly
    return toPng(node, { pixelRatio: 2, cacheBust: true });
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
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          onClick={share}
          className="border-2 border-ink bg-ink px-4 py-2 font-mono text-xs tracking-wide text-paper transition-colors hover:border-flash hover:bg-flash"
        >
          ✶ share the invite →
        </button>
        <button
          onClick={rip}
          disabled={ripping}
          className="border-2 border-ink px-4 py-2 font-mono text-xs tracking-wide transition-colors hover:bg-ink hover:text-paper disabled:opacity-50"
        >
          {ripping ? "ripping…" : "rip the poster ↓"}
        </button>
        <button
          onClick={copy}
          className="border-2 border-hairline px-4 py-2 font-mono text-xs tracking-wide text-smoke transition-colors hover:border-ink hover:text-ink"
        >
          {copied ? "copied ✶" : "copy link"}
        </button>
      </div>
    </div>
  );
}
