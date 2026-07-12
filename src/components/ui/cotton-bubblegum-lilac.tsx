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
      {/* oversized + blurred so band edges melt into cotton */}
      <div
        className="absolute -inset-[12%]"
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
      {/* gentle wash so ink type keeps contrast on top */}
      <div className="absolute inset-0 bg-paper/25" />
    </div>
  );
}
