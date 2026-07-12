import Link from "next/link";

export default function PeopleList({
  connections,
}: {
  connections: {
    id: string;
    name: string;
    kind: string;
    linkedin: string | null;
    phone: string | null;
  }[];
}) {
  if (connections.length === 0)
    return (
      <p className="font-quote italic text-smoke">
        nobody yet. show up, take your one shot, tap after the reveal.
      </p>
    );

  return (
    <ul className="flex flex-col gap-2">
      {connections.map((c) => (
        <li
          key={c.id}
          className="flex items-baseline justify-between gap-3 border-2 border-ink bg-paper px-4 py-3 text-ink"
        >
          <span className="min-w-0">
            <Link
              href={`/u/${c.name}`}
              className="font-bold lowercase transition-colors hover:text-flash"
            >
              @{c.name}
            </Link>{" "}
            <span className="font-mono text-xs text-smoke">({c.kind})</span>
          </span>
          {c.linkedin ? (
            <a
              href={c.linkedin}
              target="_blank"
              rel="noreferrer"
              className="cta-underline shrink-0 font-mono text-sm"
            >
              linkedin →
            </a>
          ) : c.phone ? (
            <span className="tnum shrink-0 font-mono text-sm">{c.phone}</span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
