import Link from "next/link";
import { faceSeed } from "@/lib/faces";
import FaceStamp from "./FaceStamp";

export type ContactSheetGuest = {
  userId: string;
  name: string;
  guestNumber: number;
  hasAvatar: boolean;
  /** avatar cache-buster — changes when they recast their face */
  avatarV?: string;
  soft: boolean;
  checkedIn: boolean;
  /** reveal album — tap to zoom */
  onClick?: () => void;
  /** shot image data url */
  shotSrc?: string;
  tapped?: boolean;
};

/** Darkroom contact sheet — 6 across, built for big rooms. */
export default function CrowdContactSheet({
  guests,
  profileHref,
  limit,
}: {
  guests: ContactSheetGuest[];
  profileHref?: (name: string) => string | undefined;
  /** cap cells — e.g. 6 for one preview row on the event page */
  limit?: number;
}) {
  const visible = limit ? guests.slice(0, limit) : guests;
  return (
    <div className="border-2 border-ink bg-night p-1.5 sm:p-2">
      <div className="flex justify-between px-0.5 pb-1">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className="h-1 w-2 rounded-[1px] bg-paper/60" />
        ))}
      </div>
      <div className="grid grid-cols-6 gap-px sm:gap-0.5 lg:grid-cols-9">
        {visible.map((g) => {
          const href = profileHref?.(g.name);
          const inner = (
            <>
              {g.shotSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={g.shotSrc}
                  alt={`${g.name}'s one shot`}
                  loading="lazy"
                  className="aspect-[3/4] w-full object-cover"
                />
              ) : g.hasAvatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/avatar/${g.userId}${g.avatarV ? `?v=${g.avatarV}` : ""}`}
                  alt={`@${g.name}`}
                  loading="lazy"
                  className="aspect-[3/4] w-full object-cover"
                />
              ) : (
                <div
                  className={`flex aspect-[3/4] w-full items-center justify-center bg-[#e8e4dc] ${
                    g.soft ? "opacity-75" : ""
                  }`}
                >
                  <FaceStamp
                    guestNumber={faceSeed(g.userId)}
                    soft={g.soft}
                    checkedIn={g.checkedIn}
                    label={`@${g.name}`}
                    size={18}
                  />
                </div>
              )}
              <span className="absolute bottom-0 left-0 right-0 truncate bg-night/85 px-0.5 py-px text-center font-mono text-[10px] leading-none text-paper/90 sm:text-[10px]">
                @{g.name}
              </span>
              {g.tapped && (
                <span className="absolute right-px top-px text-[10px] leading-none">
                  💘
                </span>
              )}
              {g.checkedIn && (
                <span className="absolute left-px top-px h-1.5 w-1.5 rounded-full bg-vermilion" />
              )}
            </>
          );

          const className = `group relative overflow-hidden border border-paper/15 transition-transform hover:z-10 hover:scale-105 ${
            g.soft && !g.checkedIn ? "opacity-80" : ""
          }`;

          if (g.onClick) {
            return (
              <button
                key={g.userId}
                type="button"
                onClick={g.onClick}
                className={className}
                title={`@${g.name}`}
              >
                {inner}
              </button>
            );
          }

          if (href) {
            return (
              <Link
                key={g.userId}
                href={href}
                className={className}
                title={`@${g.name}`}
                aria-label={`@${g.name} profile`}
              >
                {inner}
              </Link>
            );
          }

          return (
            <div key={g.userId} className={className} title={`@${g.name}`}>
              {inner}
            </div>
          );
        })}
      </div>
      <div className="flex justify-between px-0.5 pt-1">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className="h-1 w-2 rounded-[1px] bg-paper/60" />
        ))}
      </div>
    </div>
  );
}
