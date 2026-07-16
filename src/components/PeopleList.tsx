import Link from "next/link";
import { personalInk } from "@/lib/design-spec";
import { faceSeed } from "@/lib/faces";
import FaceStamp from "./FaceStamp";
import Polaroid from "./Polaroid";
import { levelName } from "@/lib/stamps";

/** Your people ✶ polaroid rows, no digits on display.
 *  The number stays private behind "text them →" (opens their thread) —
 *  the whole point is to take it offline, not to read a phone number. */

const KIND_CHIP: Record<string, string> = {
  network: "💼 network",
  crush: "💘 crush",
  bff: "🫶 bff",
};

export default function PeopleList({
  connections,
}: {
  connections: {
    id: string;
    name: string;
    kind: string;
    otherId?: string;
    hasAvatar?: boolean;
    linkedin: string | null;
    phone: string | null;
    eventTitle?: string;
    eventSlug?: string;
    pending?: boolean;
    awaitingMe?: boolean;
    nightsTogether?: number;
  }[];
}) {
  if (connections.length === 0)
    return (
      <p className="font-quote italic text-smoke">
        nobody yet. show up, take your one shot, tap after the reveal.
      </p>
    );

  return (
    <ul className="flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:items-start lg:gap-4">
      {connections.map((c) => (
        <li
          key={c.id}
          className="flex items-center gap-3 border-2 border-ink bg-paper/80 p-3 text-ink"
        >
          {/* the face ✶ their one-shot polaroid, doodle until they earn it */}
          <Polaroid
            src={c.hasAvatar && c.otherId ? `/api/avatar/${c.otherId}` : undefined}
            caption=""
            alt={`@${c.name}`}
            size="xs"
            flat
          >
            <FaceStamp
              guestNumber={faceSeed(c.otherId ?? c.name)}
              soft={false}
              checkedIn
              label={`@${c.name}`}
              size={26}
            />
          </Polaroid>

          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span
                aria-hidden
                className="crayon inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ background: personalInk(c.name) }}
              />
              <Link
                href={`/u/${c.name}`}
                className="text-lg font-extrabold lowercase leading-none transition-colors hover:text-flash"
                style={{ fontFamily: "var(--font-display)" }}
              >
                @{c.name}
              </Link>
            </span>
            <span className="mt-1.5 flex flex-wrap items-center gap-1.5 font-mono text-[10px] tracking-wide">
              <span className="whitespace-nowrap bg-powder px-1.5 py-0.5 text-ink">
                {KIND_CHIP[c.kind] ?? c.kind}
              </span>
              {c.pending && (
                <span className="whitespace-nowrap bg-flash/15 px-1.5 py-0.5 text-flash">
                  ♥ mutual · pending
                </span>
              )}
              {(c.nightsTogether ?? 1) > 1 && (
                <span className="whitespace-nowrap bg-butter px-1.5 py-0.5 text-night">
                  {/* the ladder only climbs in person */}
                  {c.nightsTogether} hangs · {levelName(c.nightsTogether ?? 0)} ♥
                </span>
              )}
              {c.eventTitle && (
                <span className="truncate text-smoke">✶ {c.eventTitle}</span>
              )}
            </span>
          </span>

          {c.pending ? (
            c.awaitingMe && c.eventSlug ? (
              <Link
                href={`/e/${c.eventSlug}/reveal`}
                className="shrink-0 border-2 border-flash bg-flash/10 px-3 py-2 font-mono text-xs text-flash transition-colors hover:bg-flash hover:text-paper"
              >
                answer →
              </Link>
            ) : (
              <span className="shrink-0 px-1 font-mono text-[10px] text-smoke">
                waiting on them
              </span>
            )
          ) : c.linkedin ? (
            <a
              href={c.linkedin}
              target="_blank"
              rel="noreferrer"
              className="shrink-0 border-2 border-ink px-3 py-2 font-mono text-xs transition-colors hover:bg-ink hover:text-paper"
            >
              linkedin →
            </a>
          ) : c.phone ? (
            <a
              href={`sms:${c.phone.startsWith("+") ? c.phone : `+${c.phone}`}`}
              className="shrink-0 border-2 border-ink bg-butter px-3 py-2 font-mono text-xs text-night transition-colors hover:bg-ink hover:text-paper"
            >
              text them →
            </a>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
