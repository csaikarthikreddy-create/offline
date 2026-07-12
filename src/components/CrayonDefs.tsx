/** Global crayon-boil filter — hand-drawn frames jittering between warp
 *  seeds, boiling-line style. Rendered once in the layout; any element
 *  opts in with the `.crayon` utility (decorative layers only — echoes,
 *  stars, stamps, doodles — never body text). */
export default function CrayonDefs() {
  return (
    <svg aria-hidden width="0" height="0" style={{ position: "absolute" }}>
      <defs>
        <filter id="uiBoil" x="-8%" y="-8%" width="116%" height="116%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.045"
            numOctaves="2"
            seed="2"
            result="warp"
          >
            <animate
              attributeName="seed"
              values="2;9;17;25;33"
              dur="0.7s"
              repeatCount="indefinite"
              calcMode="discrete"
            />
          </feTurbulence>
          <feDisplacementMap
            in="SourceGraphic"
            in2="warp"
            scale="3.4"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}
