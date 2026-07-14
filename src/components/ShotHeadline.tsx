/** Shared one-shot headline — echo type + vermilion stop. */
export default function ShotHeadline({
  dark = false,
  compact = false,
}: {
  dark?: boolean;
  compact?: boolean;
}) {
  const textClass = compact
    ? "text-2xl sm:text-3xl"
    : "text-3xl sm:text-4xl";

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <p
        className={`font-mono text-[10px] tracking-[0.3em] ${
          dark ? "text-paper/50" : "text-smoke"
        }`}
      >
        <span className={dark ? "text-vermilion" : "text-ink"}>✶</span> one
        exposure · <span className="tnum">01/01</span>
      </p>
      <span className="relative block w-fit max-w-full">
        <span
          aria-hidden
          className={`absolute inset-0 select-none font-extrabold lowercase leading-none tracking-tight ${textClass}`}
          style={{
            fontFamily: "var(--font-display)",
            color: "transparent",
            WebkitTextStroke: "1.5px var(--color-echo)",
            opacity: dark ? 0.55 : 0.9,
            transform: "translate(3px, 2px)",
          }}
        >
          take your one shot.
        </span>
        <span
          className={`relative block font-extrabold lowercase leading-none tracking-tight ${textClass} ${
            dark ? "text-paper" : "text-ink"
          }`}
          style={{ fontFamily: "var(--font-display)" }}
        >
          take your one shot<span className="text-vermilion">.</span>
        </span>
      </span>
    </div>
  );
}
