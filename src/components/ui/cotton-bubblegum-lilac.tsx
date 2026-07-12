/** "Butter Powder" — reworked from Cotton Bubblegum Lilac (serafim, 21st.dev).
 *  Pure-CSS gradient background, Repeat Bands style: soft repeating diagonal
 *  bands under a heavy blur. Zero dependencies, decorative only.
 *  Palette: #FBF0C4 butter · #FDF8E4 cream · #D6E9FB powder · #E9F2FC pale sky. */
export function GradientBackground({
  className = "",
}: {
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none overflow-hidden ${className}`}
    >
      {/* oversized + blurred so band edges melt into cotton;
          the slow drift keeps it alive without shouting */}
      <div
        className="cotton-bands absolute -inset-[16%] motion-safe:animate-[cottonDrift_75s_ease-in-out_infinite_alternate]"
        style={{
          background: `repeating-linear-gradient(
            115deg,
            #fbf0c4 0%,
            #fdf8e4 11%,
            #d6e9fb 23%,
            #e9f2fc 34%,
            #fbf0c4 46%
          )`,
          filter: "blur(52px)",
        }}
      />
      {/* after dark: deep plum night with a warm amber glow and a whisper of
          pink — candlelit rooftop energy. hidden by day (opacity 0). */}
      <div
        className="cotton-night absolute -inset-[16%] opacity-0 transition-opacity duration-700 motion-safe:animate-[cottonDrift_90s_ease-in-out_infinite_alternate]"
        style={{
          background: `radial-gradient(ellipse 55% 45% at 84% 6%, rgba(235, 178, 74, 0.34) 0%, transparent 62%),
            radial-gradient(ellipse 50% 42% at 8% 88%, rgba(118, 84, 196, 0.30) 0%, transparent 60%),
            radial-gradient(ellipse 45% 38% at 42% 46%, rgba(214, 82, 145, 0.14) 0%, transparent 65%),
            linear-gradient(158deg, #241a2c 0%, #171220 45%, #100d14 100%)`,
        }}
      />
      {/* heavier wash — the color should whisper behind the ink, not compete */}
      <div className="cotton-wash absolute inset-0 bg-paper/60" />
    </div>
  );
}
