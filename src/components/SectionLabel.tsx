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
      {mark && <span className="mr-1.5 text-ink">✶</span>}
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
