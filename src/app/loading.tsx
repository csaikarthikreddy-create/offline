/** Route loading fallback — shown while a page's server data streams in,
 *  so navigations never land on a blank frame. The brand's own metaphor:
 *  the page is "developing," like film. Pure CSS, respects reduced motion. */
export default function Loading() {
  return (
    <main
      className="flex flex-1 flex-col items-center justify-center gap-4 px-5 py-24"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="flex items-center gap-2" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="develop-dot h-2.5 w-2.5 border border-ink bg-butter"
            style={{ animationDelay: `${i * 0.16}s` }}
          />
        ))}
      </div>
      <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-smoke">
        developing…
      </p>
    </main>
  );
}
