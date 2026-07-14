import Link from "next/link";
import { daypart } from "@/lib/daypart";
import type { LiveItem } from "@/lib/services";

/** The "happening now" strip — every clock that's running for you, one row
 *  each, most actionable first. Rendered on home and profile so the latest
 *  reveal/taps are always one tap away, never behind the event page. */
export default function LiveNowStrip({ items }: { items: LiveItem[] }) {
  if (items.length === 0) return null;

  const fmtTime = (d: Date) =>
    d
      .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
      .toLowerCase();

  return (
    <div className="flex flex-col gap-2">
      {items.map((w) => {
        const [href, lead, cta] =
          w.type === "tonight"
            ? [
                `/e/${w.slug}`,
                +w.startsAt > Date.now()
                  ? `🎟 ${daypart(w.startsAt) === "night" ? "tonight" : `this ${daypart(w.startsAt)}`} ${fmtTime(w.startsAt)}`
                  : w.checkedIn && !w.tookShot
                    ? "📸 one shot loaded"
                    : "🎟 doors are open",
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
                    "⏳ taps open",
                    `${w.myTaps > 0 ? `${w.myTaps} sent · ` : ""}reveal →`,
                  ]
                : [
                    `/e/${w.slug}`,
                    "🎞 developing",
                    `opens ${fmtTime(w.developsAt)} →`,
                  ];
        return (
          <Link
            key={`${w.type}-${w.slug}-${"otherName" in w ? w.otherName : ""}`}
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
      })}
    </div>
  );
}
