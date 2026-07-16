/** Classic instant film — fat white caption band, Caveat handwriting only. */

import type { ReactNode } from "react";
import { APP_TZ, tzParts } from "@/lib/dates";

type Size = "xs" | "sm" | "md" | "lg";

const HAND = "var(--font-reenie), 'Reenie Beanie', cursive";

function captionPx(text: string, size: Size): number {
  const n = text.trim().length;
  if (size === "xs") return n <= 5 ? 14 : 13;
  if (size === "sm") return n <= 8 ? 18 : n <= 14 ? 16 : 14;
  if (size === "lg") return n <= 8 ? 32 : n <= 14 ? 28 : n <= 22 ? 24 : n <= 32 ? 20 : 18;
  return n <= 8 ? 24 : n <= 14 ? 20 : n <= 22 ? 17 : 15;
}

function datePx(size: Size): number {
  if (size === "xs") return 0;
  if (size === "sm") return 13;
  if (size === "lg") return 18;
  return 15;
}

function fmtDate(d: Date | string) {
  const x = typeof d === "string" ? new Date(d) : d;
  if (Number.isNaN(+x)) return null;
  return x
    .toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "2-digit",
      timeZone: APP_TZ,
    })
    .toLowerCase();
}

/** mm/dd/yyyy in the club's timezone — the orange digicam corner stamp. */
function digicamStamp(d: Date) {
  const p = tzParts(d);
  return `${String(p.month + 1).padStart(2, "0")}/${String(p.day).padStart(2, "0")}/${p.year}`;
}

export default function Polaroid({
  src,
  caption,
  date,
  size = "md",
  alt,
  flat = false,
  children,
}: {
  src?: string;
  caption: string;
  date?: Date | string | null;
  size?: Size;
  alt?: string;
  flat?: boolean;
  /** replaces photo when no src — doodle avatars, etc. */
  children?: ReactNode;
}) {
  const shell =
    size === "xs"
      ? "w-12"
      : size === "sm"
        ? "w-[5.25rem]"
        : size === "lg"
          ? "w-44"
          : "w-[7.5rem]";

  const band =
    size === "xs"
      ? "min-h-[0.85rem]"
      : size === "sm"
        ? "min-h-[1.1rem]"
        : size === "lg"
          ? "min-h-[2.5rem]"
          : "min-h-[1.75rem]";

  const when = date ? fmtDate(date) : null;
  const clamp = size === "xs" || size === "sm" ? 1 : 2;
  const capSize = captionPx(caption, size);
  const whenSize = datePx(size);
  const hasCaption = caption.trim().length > 0 || !!when;

  return (
    <figure
      data-size={size}
      className={`polaroid-film relative shrink-0 ${shell}`}
      title={caption}
    >
      <div
        className={`polaroid-shell flex flex-col ${
          hasCaption ? "" : "polaroid-shell--tight"
        }`}
      >
        <div className="polaroid-photo relative shrink-0 overflow-hidden">
          {src ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={alt ?? caption} className="aspect-[3/4] w-full object-cover" />
              <div aria-hidden className="polaroid-digicam-haze" />
              <div aria-hidden className="polaroid-digicam-tint" />
              {when && size !== "xs" && date && (
                <span className="polaroid-digicam-stamp">
                  {digicamStamp(
                    typeof date === "string" ? new Date(date) : date,
                  )}
                </span>
              )}
            </>
          ) : (
            <div className="flex aspect-[3/4] w-full items-center justify-center bg-[#e8e4dc]">
              {children}
            </div>
          )}
        </div>

        {hasCaption && (
          <figcaption
            className={`polaroid-band ${band} flex flex-col items-center justify-center px-1 pt-0.5 pb-0.5`}
          >
            <span
              className="polaroid-caption w-full text-center leading-[1.05] text-[#2c241c]"
              style={{
                fontFamily: HAND,
                fontWeight: 400,
                fontSize: capSize,
                display: "-webkit-box",
                WebkitLineClamp: clamp,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}
            >
              {caption}
            </span>
            {when && whenSize > 0 && (
              <span
                className="polaroid-date mt-0.5 w-full text-center leading-none text-[#6a6258]"
                style={{
                  fontFamily: HAND,
                  fontWeight: 500,
                  fontSize: whenSize,
                }}
              >
                {when}
              </span>
            )}
          </figcaption>
        )}
      </div>
    </figure>
  );
}
