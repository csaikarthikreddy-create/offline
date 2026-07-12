/** "Cotton Bubblegum Lilac" — serafim, 21st.dev.
 *  Pure-CSS gradient background, Repeat Bands style (21st.dev Gradient
 *  Builder): four pastels in soft repeating diagonal bands under a heavy
 *  blur. Zero dependencies, static, decorative only.
 *  Palette: #FCE4EC pale pink · #F7B7D2 bubblegum · #BFD8F2 soft blue ·
 *  #E3D5F5 lilac. */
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
        className="absolute -inset-[16%] motion-safe:animate-[cottonDrift_75s_ease-in-out_infinite_alternate]"
        style={{
          background: `repeating-linear-gradient(
            115deg,
            #fce4ec 0%,
            #f7b7d2 11%,
            #bfd8f2 23%,
            #e3d5f5 34%,
            #fce4ec 46%
          )`,
          filter: "blur(52px)",
        }}
      />
      {/* heavier wash — the color should whisper behind the ink, not compete */}
      <div className="absolute inset-0 bg-paper/60" />
    </div>
  );
}
