/** The one way errors look: a stamped card in the brand voice, announced
 *  to screen readers, never a bare red string that shifts the layout. */
export default function ErrorStamp({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className={`w-fit border-2 border-alarm bg-paper/90 px-3 py-1.5 font-mono text-xs tracking-wide text-alarm ${className}`}
    >
      ✶ {children}
    </p>
  );
}
