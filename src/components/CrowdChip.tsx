import { faceSeed } from "@/lib/faces";
import FaceStamp from "./FaceStamp";
import Polaroid from "./Polaroid";

const pad = (n: number) => String(n).padStart(3, "0");

function tiltDeg(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return (Math.abs(h) % 7) - 3;
}

/** Tiny polaroid for the crowd wall — cute at 8 or 80. Name on hover only. */
export default function CrowdChip({
  userId,
  name,
  guestNumber,
  hasAvatar,
  soft,
  checkedIn,
}: {
  userId: string;
  name: string;
  guestNumber: number;
  hasAvatar: boolean;
  soft: boolean;
  checkedIn: boolean;
}) {
  const label =
    soft && !checkedIn
      ? `@${name} · maybe`
      : checkedIn
        ? `@${name} · inside`
        : `@${name}`;
  const cap = name.length <= 6 ? name : name.slice(0, 5) + "…";
  const rot = tiltDeg(userId);

  return (
    <span
      className="group relative inline-flex shrink-0 flex-col items-center"
      style={{ transform: rot ? `rotate(${rot}deg)` : undefined }}
      tabIndex={0}
    >
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1 hidden -translate-x-1/2 whitespace-nowrap border border-ink bg-ink px-2 py-0.5 font-mono text-[9px] tracking-wide text-paper group-hover:block group-focus-visible:block"
      >
        {label}
      </span>
      <div
        className={
          checkedIn
            ? "ring-1 ring-vermilion ring-offset-1 ring-offset-paper"
            : soft
              ? "ring-1 ring-dashed ring-smoke ring-offset-1 ring-offset-paper"
              : ""
        }
      >
        <Polaroid
          src={hasAvatar ? `/api/avatar/${userId}` : undefined}
          caption={cap}
          alt={label}
          size="xs"
          flat
        >
          <FaceStamp
            guestNumber={faceSeed(userId)}
            soft={soft}
            checkedIn={checkedIn}
            label={label}
            size={18}
          />
        </Polaroid>
      </div>
      <span
        className="polaroid-date tnum mt-0.5 text-[7px] leading-none text-smoke"
        style={{ fontFamily: "var(--font-reenie), 'Reenie Beanie', cursive", fontWeight: 400 }}
      >
        {pad(guestNumber)}
      </span>
    </span>
  );
}
