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
}: {
  href: string;
  label: string;
  count: number;
  hint?: string;
  sub?: string;
  compact?: boolean;
}) {
  if (compact) {
    return (
      <Link
        href={href}
        className="group flex w-full items-center justify-between gap-3 border-2 border-ink bg-paper px-3 py-2.5 text-ink shadow-[3px_3px_0_var(--color-flash)] transition-colors hover:border-flash"
      >
        <span className="min-w-0">
          <span className="font-mono text-[10px] tracking-[0.22em] text-smoke">
            <Star className="mr-1" />
            {label}
          </span>
          {sub && (
            <span className="mt-0.5 block font-mono text-[9px] tracking-wide text-smoke/80">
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
            className="font-mono text-xs text-smoke transition-transform group-hover:translate-x-0.5 group-hover:text-flash"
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
      className="group flex flex-1 items-center justify-between gap-4 border-2 border-ink bg-paper px-4 py-5 text-ink shadow-[4px_4px_0_var(--color-ink)] transition-colors hover:border-flash hover:shadow-[4px_4px_0_var(--color-flash)]"
    >
      <span className="min-w-0">
        <span className="font-mono text-[10px] tracking-[0.25em] text-smoke">
          <Star className="mr-1" />
          {label}
        </span>
        {hint && (
          <span className="mt-1 block font-quote text-sm italic text-smoke">
            {hint}
          </span>
        )}
        {sub && (
          <span className="mt-1 block font-mono text-[9px] tracking-wide text-smoke/80">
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
          className="font-mono text-sm text-smoke transition-transform group-hover:translate-x-0.5 group-hover:text-flash"
        >
          →
        </span>
      </span>
    </Link>
  );
}
