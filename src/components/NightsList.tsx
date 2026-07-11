import Link from "next/link";

const fmtDate = (d: Date) =>
  d
    .toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    .toLowerCase();

export default function NightsList({
  events,
  userId,
  empty,
  past = false,
}: {
  events: {
    id: string;
    slug: string;
    title: string;
    startsAt: Date;
    hostId: string;
    revealedAt: Date | null;
  }[];
  userId: string;
  empty?: string;
  past?: boolean;
}) {
  if (events.length === 0)
    return (
      <p className="font-quote italic text-smoke">
        {empty ??
          (past
            ? "no past nights yet."
            : "nothing coming up. text one sentence. that\u2019s all it takes.")}
      </p>
    );

  return (
    <ul className="flex flex-col gap-2">
      {events.map((e) => (
        <li key={e.id}>
          <Link
            href={`/e/${e.slug}`}
            className={`flex items-baseline justify-between gap-3 border-2 border-ink bg-paper px-4 py-3 text-ink transition-colors hover:border-flash ${
              past ? "opacity-80" : ""
            }`}
          >
            <span className="flex min-w-0 items-baseline gap-2.5">
              <span className="truncate font-bold">{e.title}</span>
              {e.hostId === userId && (
                <span className="shrink-0 font-mono text-[10px] tracking-widest text-flash">
                  hosting
                </span>
              )}
            </span>
            <span className="tnum shrink-0 font-mono text-xs text-smoke">
              {fmtDate(e.startsAt)}
              {e.revealedAt ? " ✶ developed" : ""}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
