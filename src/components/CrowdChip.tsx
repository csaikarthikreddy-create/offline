import Link from "next/link";
import { faceSeed } from "@/lib/faces";
import { personalInk } from "@/lib/design-spec";
import FaceStamp from "./FaceStamp";
import Polaroid from "./Polaroid";

const pad = (n: number) => String(n).padStart(3, "0");

/** A guest in the crowd — a real polaroid with the name + status always
 *  visible (no hover, so it reads on a phone). Sizes up for the grid. */
export default function CrowdChip({
  userId,
  name,
  guestNumber,
  hasAvatar,
  avatarV,
  soft,
  checkedIn,
  size = "sm",
  profileHref,
}: {
  userId: string;
  name: string;
  guestNumber: number;
  hasAvatar: boolean;
  /** avatar cache-buster — changes when they recast their face */
  avatarV?: string;
  soft: boolean;
  checkedIn: boolean;
  size?: "sm" | "md";
  profileHref?: string;
}) {
  const stampSize = size === "md" ? 40 : 30;

  const polaroid = (
    <div
      className={
        checkedIn
          ? "ring-2 ring-vermilion ring-offset-2 ring-offset-paper"
          : soft
            ? "opacity-75 ring-1 ring-dashed ring-smoke ring-offset-2 ring-offset-paper"
            : ""
      }
    >
      <Polaroid
        src={
          hasAvatar
            ? `/api/avatar/${userId}${avatarV ? `?v=${avatarV}` : ""}`
            : undefined
        }
        caption={`@${name}`}
        alt={`@${name}`}
        size={size}
        flat
      >
        <FaceStamp
          guestNumber={faceSeed(userId)}
          soft={soft}
          checkedIn={checkedIn}
          label={`@${name}`}
          size={stampSize}
        />
      </Polaroid>
    </div>
  );

  return (
    <div className="flex flex-col items-center gap-1">
      {profileHref ? (
        <Link
          href={profileHref}
          className="rounded-sm outline-offset-4 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-ink"
          aria-label={`@${name} profile`}
        >
          {polaroid}
        </Link>
      ) : (
        polaroid
      )}

      <span className="tnum flex items-center gap-1 font-mono text-[10px] text-smoke">
        <span
          aria-hidden
          className={`inline-block h-1.5 w-1.5 rounded-full ${
            soft ? "bg-smoke/50" : ""
          }`}
          style={soft ? undefined : { background: personalInk(name) }}
        />
        {checkedIn ? "inside" : soft ? "maybe" : `№ ${pad(guestNumber)}`}
      </span>
    </div>
  );
}
