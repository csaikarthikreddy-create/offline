/** one tiny face stamp — deterministic per person, a stamp not a profile.
 *  dotted = maybe · full = going · pink = inside. */

export default function FaceStamp({
  guestNumber,
  soft,
  checkedIn,
  label,
  size = 30,
}: {
  guestNumber: number;
  soft: boolean;
  checkedIn: boolean;
  label: string;
  size?: number;
}) {
  const n = guestNumber;
  const eyes = n % 3;
  const mouth = (n * 7) % 3;
  const tilt = ((n * 13) % 11) - 5;
  const maybe = soft && !checkedIn;

  const stroke = checkedIn
    ? "var(--color-paper)"
    : maybe
      ? "var(--color-smoke)"
      : "var(--color-ink)";
  const fill = checkedIn
    ? "var(--color-vermilion)"
    : maybe
      ? "transparent"
      : "var(--color-paper)";
  const featureDash = maybe ? "2.5 2.5" : undefined;
  const ringDash = maybe ? "3 3" : undefined;

  return (
    <span className="group relative inline-flex" tabIndex={0}>
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1.5 hidden -translate-x-1/2 whitespace-nowrap bg-ink px-2 py-1 font-mono text-[10px] tracking-wide text-paper group-hover:block group-focus-visible:block"
      >
        {label}
      </span>
      <svg
        viewBox="0 0 32 32"
        width={size}
        height={size}
        style={{ transform: `rotate(${tilt}deg)`, opacity: maybe ? 0.85 : 1 }}
        role="img"
        aria-label={label}
      >
        <circle
          cx="16"
          cy="16"
          r="13.5"
          fill={fill}
          stroke={checkedIn ? "var(--color-vermilion)" : stroke}
          strokeWidth={maybe ? 1.8 : 2}
          strokeDasharray={ringDash}
        />
        {eyes === 0 && (
          <>
            <circle cx="11.5" cy="13" r="1.8" fill={maybe ? "none" : stroke} stroke={stroke} strokeWidth="1.5" strokeDasharray={featureDash} />
            <circle cx="20.5" cy="13" r="1.8" fill={maybe ? "none" : stroke} stroke={stroke} strokeWidth="1.5" strokeDasharray={featureDash} />
          </>
        )}
        {eyes === 1 && (
          <>
            <path d="M 9.5 13.5 Q 11.5 10.5 13.5 13.5" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeDasharray={featureDash} />
            <path d="M 18.5 13.5 Q 20.5 10.5 22.5 13.5" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeDasharray={featureDash} />
          </>
        )}
        {eyes === 2 && (
          <>
            <circle cx="11.5" cy="13" r="2.6" fill="none" stroke={stroke} strokeWidth="1.6" strokeDasharray={featureDash} />
            <circle cx="20.5" cy="13" r="2.6" fill="none" stroke={stroke} strokeWidth="1.6" strokeDasharray={featureDash} />
          </>
        )}
        {mouth === 0 && (
          <path d="M 11 19.5 Q 16 24 21 19.5" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeDasharray={featureDash} />
        )}
        {mouth === 1 &&
          (maybe ? (
            <path d="M 11 19 Q 16 25.5 21 19" fill="none" stroke={stroke} strokeWidth="2" strokeDasharray={featureDash} />
          ) : (
            <path d="M 11 19 Q 16 25.5 21 19 Z" fill={stroke} />
          ))}
        {mouth === 2 && (
          <>
            <path d="M 11.5 20 Q 16 24.5 20.5 20" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeDasharray={featureDash} />
            {!maybe && (
              <>
                <circle cx="9" cy="17.5" r="1.1" fill={stroke} opacity="0.5" />
                <circle cx="23" cy="17.5" r="1.1" fill={stroke} opacity="0.5" />
              </>
            )}
          </>
        )}
      </svg>
    </span>
  );
}
