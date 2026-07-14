import Link from "next/link";
import ShotHeadline from "./ShotHeadline";

/** The one-shot card — same on the event page and after check-in. */
export default function OneShotCTA({ slug }: { slug: string }) {
  return (
    <Link
      href={`/e/${slug}/shot`}
      className="group stamp flex items-end justify-between gap-3 px-3.5 py-3 transition-transform hover:-translate-y-0.5 active:scale-[0.99]"
    >
      <ShotHeadline compact />
      <span className="shrink-0 font-mono text-lg leading-none text-vermilion transition-transform group-hover:translate-x-1">
        →
      </span>
    </Link>
  );
}
