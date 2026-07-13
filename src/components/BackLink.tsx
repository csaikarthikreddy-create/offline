"use client";

/** Browser back when possible — otherwise a safe fallback. */
export default function BackLink({
  fallback = "/",
  className = "mb-8 w-fit self-start font-mono text-xs tracking-wide text-smoke transition-colors hover:text-ink",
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
