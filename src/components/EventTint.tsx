/** The page wears the party's inks — two soft radial washes in the event's
 *  own accent colors, floating over the global backdrop but behind content.
 *  A hot-pink rave glows pink at the edges; a pool party goes aqua. */
export default function EventTint({
  accent,
  accentB,
}: {
  accent: string;
  accentB: string;
}) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 70% 55% at 8% 0%, ${accent}26 0%, transparent 60%),
            radial-gradient(ellipse 65% 50% at 100% 78%, ${accentB}22 0%, transparent 60%),
            radial-gradient(ellipse 45% 35% at 85% 8%, ${accent}14 0%, transparent 65%)`,
        }}
      />
    </div>
  );
}
