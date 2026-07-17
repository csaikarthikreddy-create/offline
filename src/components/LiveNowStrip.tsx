import Link from "next/link";
import { daypart } from "@/lib/daypart";
import { fmtTime } from "@/lib/dates";
import type { LiveItem } from "@/lib/services";
import Countdown from "./Countdown";

/** The "happening now" strip — every clock that's running for you, most
 *  actionable first: tonight's doors, someone waiting on an answer, albums
 *  developing. "taps open" is the least urgent clock (a 3-day window), so
 *  past two of them they fold into one line instead of walling the page. */

function Row({ w }: { w: LiveItem }) {
  const [href, lead, cta]: [string, string, React.ReactNode] =
    w.type === "tonight"
      ? [
          `/e/${w.slug}`,
          +w.startsAt > Date.now()
            ? `✶ ${daypart(w.startsAt) === "night" ? "tonight" : `this ${daypart(w.startsAt)}`} ${fmtTime(w.startsAt)}`
            : w.checkedIn && !w.tookShot
              ? "◉ one shot loaded"
              : "✶ doors are open",
          w.checkedIn
            ? w.tookShot
              ? "you're in →"
              : "take it →"
            : "check in →",
        ]
      : w.type === "ask"
        ? [
            `/e/${w.slug}/reveal`,
            `♥ @${w.otherName} tapped ${w.kind} back`,
            "answer →",
          ]
        : w.type === "taps"
          ? [
              `/e/${w.slug}/reveal`,
              "♥ taps open",
              `${w.myTaps > 0 ? `${w.myTaps} sent · ` : ""}reveal →`,
            ]
          : [
              `/e/${w.slug}`,
              "🎞 in the darkroom",
              <>
                develops in{" "}
                <Countdown target={w.developsAt} className="tnum text-alarm" />{" "}
                →
              </>,
            ];
  return (
    <Link
      href={href}
      className={`flex items-center justify-between gap-3 border-2 border-ink px-3 py-2 transition-colors hover:bg-ink hover:text-paper ${
        w.type === "ask" ? "bg-flash/15 border-flash" : "bg-butter"
      }`}
    >
      <span className="min-w-0 truncate font-mono text-xs tracking-wide">
        {lead} <span className="mx-1">✶</span>
        <span className="font-bold lowercase">{w.title}</span>
      </span>
      <span className="shrink-0 font-mono text-[10px] tracking-widest">
        {cta}
      </span>
    </Link>
  );
}

export default function LiveNowStrip({ items }: { items: LiveItem[] }) {
  if (items.length === 0) return null;

  const taps = items.filter((w) => w.type === "taps");
  const direct = items.filter((w) => w.type !== "taps");
  const fold = taps.length > 2;
  const sent = taps.reduce(
    (n, w) => n + (w.type === "taps" ? w.myTaps : 0),
    0,
  );

  const key = (w: LiveItem) =>
    `${w.type}-${w.slug}-${"otherName" in w ? w.otherName : ""}`;

  return (
    <div className="flex flex-col gap-2">
      {direct.map((w) => (
        <Row key={key(w)} w={w} />
      ))}
      {!fold &&
        taps.map((w) => (
          <Row key={key(w)} w={w} />
        ))}
      {fold && (
        <details className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 border-2 border-ink bg-butter px-3 py-2 font-mono transition-colors hover:bg-ink hover:text-paper [&::-webkit-details-marker]:hidden">
            <span className="min-w-0 truncate text-xs tracking-wide">
              ♥ taps open <span className="mx-1">✶</span>
              <span className="font-bold">
                {taps.length} nights{sent > 0 ? ` · ${sent} sent` : ""}
              </span>
            </span>
            <span className="shrink-0 text-[10px] tracking-widest">
              <span className="group-open:hidden">see them ↓</span>
              <span className="hidden group-open:inline">fold ↑</span>
            </span>
          </summary>
          <div className="mt-2 flex flex-col gap-2 border-l-2 border-butter pl-2.5">
            {taps.map((w) => (
              <Row key={key(w)} w={w} />
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
