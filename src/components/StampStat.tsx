import Link from "next/link";

/** Stamped receipt chips — tap through when href is set. */
export default function StampStat({
  label,
  value,
  compact = false,
  href,
}: {
  label: string;
  value: number;
  compact?: boolean;
  href?: string;
}) {
  const inner = (
    <>
      <span
        aria-hidden
        className="absolute -top-1.5 left-2 bg-butter px-1 font-mono text-[9px] tracking-[0.3em] text-ink"
      >
        ✶
      </span>
      <span
        className={`tnum font-extrabold leading-none tracking-tight ${
          compact ? "text-2xl" : "text-3xl"
        }`}
        style={{ fontFamily: "var(--font-display)" }}
      >
        {String(value).padStart(2, "0")}
      </span>
      <span className="mt-1 font-mono text-[9px] tracking-[0.22em] text-smoke">
        {label}
      </span>
    </>
  );

  const className = `stamp relative flex flex-col items-center transition-colors ${
    compact ? "min-w-[4.5rem] px-3 py-2" : "min-w-[5.5rem] px-4 py-3"
  } ${href ? "hover:border-flash" : ""}`;

  if (href) {
    return (
      <Link href={href} className={className}>
        {inner}
      </Link>
    );
  }

  return <div className={className}>{inner}</div>;
}
