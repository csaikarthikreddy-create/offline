/** Film-grain overlay — Vintage Analog technique (SVG feTurbulence, opacity .12).
 *  Pure decoration, pointer-events none, zero JS. */
export default function Grain() {
  return (
    <svg
      aria-hidden
      className="pointer-events-none fixed inset-0 h-full w-full opacity-[0.12] mix-blend-multiply"
      style={{ zIndex: 100 }}
    >
      <filter id="grain">
        <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#grain)" />
    </svg>
  );
}
