import Link from "next/link";
import { Star } from "./SectionLabel";

/** Profile section door — tap through to film roll, nights, people. */
export default function ProfileNavLink({
  href,
  label,
  count,
  hint,
  sub,
  compact = false,
  tile = false,
}: {
  href: string;
  label: string;
  count: number;
  hint?: string;
  sub?: string;
  compact?: boolean;
  /** square stat tile — three across on the profile */
  tile?: boolean;
}) {
  if (tile) {
    return (
      <Link
        href={href}
        className="group flex flex-col items-center justify-center gap-0.5 border-2 border-ink bg-paper px-1 py-2 text-center shadow-[2px_2px_0_var(--color-butter)] transition-all hover:-translate-y-0.5 hover:border-pink hover:shadow-[3px_3px_0_var(--color-flash)] sm:gap-1 sm:py-3 sm:shadow-[3px_3px_0_var(--color-butter)]"
      >
        <span
          className="tnum text-xl font-extrabold leading-none text-ink transition-colors group-hover:text-pink sm:text-2xl"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {String(count).padStart(2, "0")}
        </span>
        <span className="font-mono text-[8px] font-bold tracking-wider text-ink sm:text-[10px] sm:tracking-widest">
          {label}{" "}
          <span
            aria-hidden
            className="inline-block text-smoke transition-transform group-hover:translate-x-0.5 group-hover:text-pink"
          >
            →
          </span>
        </span>
      </Link>
    );
  }

  if (compact) {
    return (
      <Link
        href={href}
        className="group flex w-full items-center justify-between gap-3 border-2 border-ink bg-paper px-3 py-2.5 text-ink transition-colors hover:border-pink"
      >
        <span className="min-w-0">
          <span className="font-mono text-[10px] tracking-widest text-smoke">
            <Star className="mr-1" />
            {label}
          </span>
          {sub && (
            <span className="mt-0.5 block font-mono text-[10px] tracking-wide text-smoke/80">
              {sub}
            </span>
          )}
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          <span
            className="tnum text-xl font-extrabold leading-none text-ink"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {String(count).padStart(2, "0")}
          </span>
          <span
            aria-hidden
            className="font-mono text-xs text-smoke transition-transform group-hover:translate-x-0.5 group-hover:text-pink"
          >
            →
          </span>
        </span>
      </Link>
    );
  }

  return (
    <Link
      href={href}
      className="group flex flex-1 items-center justify-between gap-4 border-2 border-ink bg-paper px-4 py-5 text-ink transition-colors hover:border-pink"
    >
      <span className="min-w-0">
        <span className="font-mono text-[10px] tracking-[0.3em] text-smoke">
          <Star className="mr-1" />
          {label}
        </span>
        {hint && (
          <span className="mt-1 block font-quote text-sm italic text-smoke">
            {hint}
          </span>
        )}
        {sub && (
          <span className="mt-1 block font-mono text-[10px] tracking-wide text-smoke/80">
            {sub}
          </span>
        )}
      </span>
      <span className="flex shrink-0 items-center gap-2">
        <span
          className="tnum text-2xl font-extrabold leading-none text-ink"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {String(count).padStart(2, "0")}
        </span>
        <span
          aria-hidden
          className="font-mono text-sm text-smoke transition-transform group-hover:translate-x-0.5 group-hover:text-pink"
        >
          →
        </span>
      </span>
    </Link>
  );
}
