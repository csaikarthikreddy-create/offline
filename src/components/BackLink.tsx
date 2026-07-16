"use client";

/** Browser back when possible — otherwise a safe fallback. */
export default function BackLink({
  fallback = "/",
  className = "mb-6 inline-flex w-fit items-center gap-1.5 self-start border-2 border-ink bg-paper px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-widest text-ink transition-colors hover:bg-ink hover:text-paper",
}: {
  fallback?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        if (typeof window !== "undefined" && window.history.length > 1) {
          window.history.back();
        } else {
          window.location.href = fallback;
        }
      }}
      className={className}
    >
      ← back
    </button>
  );
}
