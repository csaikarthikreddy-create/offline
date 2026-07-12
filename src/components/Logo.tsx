/** The wordmark: display type with a misprint echo, a hot pink
 *  full stop, and a struck-through signal glyph — offline, literally.
 *  On hover the echo snaps into register (the print aligns). */
export default function Logo({
  size = "nav",
}: {
  size?: "nav" | "ticket" | "hero" | "poster";
}) {
  const hero = size === "hero";
  const poster = size === "poster";
  const ticket = size === "ticket";
  const wordSize = hero
    ? "3.75rem"
    : poster
      ? "1.5rem"
      : ticket
        ? "0.95rem"
        : "1.25rem";
  const iconSize = hero ? 30 : poster ? 16 : ticket ? 10 : 13;
  const iconOffset = hero ? 6 : poster ? 3 : ticket ? 1 : 2;
  return (
    <span
      className={`group inline-flex items-baseline ${
        hero ? "gap-3" : poster ? "gap-1.5" : ticket ? "gap-1" : "gap-2"
      }`}
    >
      <span className="relative inline-block">
        {/* the misprint echo only reads at poster size */}
        {hero && (
          <span
            aria-hidden
            className="crayon absolute inset-0 select-none font-extrabold lowercase leading-none tracking-tight transition-transform duration-200 group-hover:translate-x-0 group-hover:translate-y-0"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "3.75rem",
              color: "transparent",
              WebkitTextStroke: "2px var(--color-pink)",
              opacity: 0.9,
              transform: "translate(4px, 3px)",
            }}
          >
            offline
          </span>
        )}
        <span
          className="relative font-extrabold lowercase leading-none tracking-tight"
          style={{
            fontFamily: "var(--font-display)",
            fontSize: wordSize,
          }}
        >
          offline
          <span className="text-pink">.</span>
        </span>
      </span>
      {/* dead signal bars — the last one struck out */}
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 24 24"
        aria-hidden
        className="crayon crayon-wiggle shrink-0 self-end"
        style={{ marginBottom: iconOffset }}
      >
        <rect x="2" y="14" width="4" height="8" fill="currentColor" />
        <rect x="10" y="8" width="4" height="14" fill="currentColor" />
        <rect
          x="18"
          y="2"
          width="4"
          height="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <line
          x1="0"
          y1="24"
          x2="24"
          y2="0"
          stroke="var(--color-pink)"
          strokeWidth="2.5"
        />
      </svg>
    </span>
  );
}
