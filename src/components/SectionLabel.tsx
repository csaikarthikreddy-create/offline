/** Section labels — THE one mini-title style, used for every "the passport",
 *  "up next", "who's coming" header in the app. A butter-highlit ✶ chip,
 *  then letterspaced lowercase mono. `note` prints a quiet detail to the
 *  right (a count, a hint) on the same baseline. Don't hand-roll these —
 *  route section headers through here so they all read as one system. */
export default function SectionLabel({
  children,
  mark = true,
  note,
  className = "",
}: {
  children: React.ReactNode;
  mark?: boolean;
  /** trailing detail — a count or one-word hint, whispered to the right */
  note?: React.ReactNode;
  className?: string;
}) {
  return (
    <h2
      className={`mb-3 flex items-center gap-2 font-mono text-[13px] font-bold uppercase tracking-[0.18em] text-ink ${className}`}
    >
      {mark && (
        <span className="crayon crayon-wiggle inline-block shrink-0 border border-ink bg-butter px-1 py-0.5 text-[11px] leading-none text-ink">
          ✶
        </span>
      )}
      <span className="min-w-0 flex-1">{children}</span>
      {note != null && (
        <span className="shrink-0 font-normal normal-case tracking-[0.12em] text-smoke">
          {note}
        </span>
      )}
    </h2>
  );
}

/** Inline ink star — for taglines, footers, chip captions. */
export function Star({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden className={`text-ink ${className}`}>
      ✶
    </span>
  );
}

/** Page title with the wordmark's misprint echo — THE heading style.
 *  Every big lowercase h1 in the app goes through this. */
export function EchoTitle({
  children,
  className = "text-4xl",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className="relative w-fit max-w-full">
      <span
        aria-hidden
        className={`echo crayon absolute inset-0 select-none font-extrabold lowercase leading-none tracking-tight ${className}`}
        style={{
          fontFamily: "var(--font-display)",
          transform: "translate(3px, 2px)",
        }}
      >
        {children}
      </span>
      <h1
        className={`relative break-words font-extrabold lowercase leading-none tracking-tight text-ink ${className}`}
        style={{ fontFamily: "var(--font-display)" }}
      >
        {children}
      </h1>
    </div>
  );
}
