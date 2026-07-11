import Link from "next/link";

const fmtDate = (d: Date) =>
  d
    .toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    })
    .toLowerCase();

const fmtTime = (d: Date) =>
  d
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    .toLowerCase()
    .replace(" ", "");

type DiscoverEvent = {
  id: string;
  slug: string;
  title: string;
  startsAt: Date;
  capacity: number;
  vibe: string;
  revealedAt: Date | null;
  host: { id: string; name: string };
  rsvps: { userId: string }[];
};

function guestCount(e: DiscoverEvent, hostId: string) {
  return e.rsvps.filter((r) => r.userId !== hostId).length;
}

export default function DiscoverList({
  events,
  viewerId,
  empty,
  past = false,
}: {
  events: DiscoverEvent[];
  viewerId?: string | null;
  empty?: string;
  past?: boolean;
}) {
  if (events.length === 0) {
    return (
      <p className="font-quote italic text-smoke">
        {empty ?? "nothing on the calendar yet. be the first — text one sentence."}
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-2">
      {events.map((e) => {
        const inCount = guestCount(e, e.host.id);
        const spotsLeft = Math.max(0, e.capacity - inCount);
        const hosting = viewerId === e.host.id;
        const going = viewerId
          ? e.rsvps.some((r) => r.userId === viewerId)
          : false;

        return (
          <li key={e.id}>
            <Link
              href={`/e/${e.slug}`}
              className={`flex flex-col gap-1 border-2 border-ink bg-paper px-4 py-3 text-ink transition-colors hover:border-flash ${
                past ? "opacity-80" : ""
              }`}
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate font-bold">{e.title}</span>
                <span className="tnum shrink-0 font-mono text-xs text-smoke">
                  {past
                    ? e.revealedAt
                      ? "developed"
                      : "happened"
                    : spotsLeft > 0
                      ? `${spotsLeft} left`
                      : "full"}
                </span>
              </span>
              <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 font-mono text-[10px] tracking-wide text-smoke">
                <span>
                  {fmtDate(e.startsAt)} · {fmtTime(e.startsAt)}
                </span>
                <span className="text-ink/30">·</span>
                <span>@{e.host.name}</span>
                {hosting && (
                  <span className="text-flash">hosting</span>
                )}
                {going && !hosting && (
                  <span className="text-flash">you&apos;re in</span>
                )}
                {e.revealedAt && (
                  <span className="text-smoke">✶ developed</span>
                )}
              </span>
              {e.vibe ? (
                <span className="truncate font-quote text-xs italic text-smoke/80">
                  {e.vibe}
                </span>
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
