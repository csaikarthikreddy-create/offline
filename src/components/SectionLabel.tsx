/** Section labels — ink ✶ as the brand mark. short, mono, lowercase. */
export default function SectionLabel({
  children,
  mark = true,
  className = "",
}: {
  children: React.ReactNode;
  mark?: boolean;
  className?: string;
}) {
  return (
    <h2
      className={`mb-2 font-mono text-xs tracking-widest text-smoke ${className}`}
    >
      {mark && <span className="crayon crayon-wiggle mr-1.5 inline-block bg-butter px-1 text-ink">✶</span>}
      {children}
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
