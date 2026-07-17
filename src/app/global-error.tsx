"use client";

import { useEffect } from "react";

/** Last-resort boundary — catches errors in the root layout itself, so it
 *  must render its own <html>/<body> and can't assume the app's CSS loaded.
 *  Styled inline in the brand's paper/ink so even a total failure stays on
 *  brand instead of an unstyled browser error. */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 20,
          padding: 24,
          background: "#faf8f2",
          color: "#211d17",
          fontFamily:
            "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontFamily: "Georgia, serif",
            fontWeight: 800,
            fontSize: 40,
            lineHeight: 1,
          }}
        >
          offline<span style={{ color: "#ff2d92" }}>.</span>
        </div>
        <div
          style={{
            border: "2px solid #211d17",
            background: "#f6e39c",
            padding: "6px 12px",
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: "0.25em",
            textTransform: "uppercase",
          }}
        >
          ✶ fault
        </div>
        <p style={{ maxWidth: 360, fontSize: 15, color: "#6b665d" }}>
          the whole sheet jammed. reload and we&apos;ll re-print the page.
        </p>
        <button
          type="button"
          onClick={reset}
          style={{
            border: "2px solid #211d17",
            background: "#211d17",
            color: "#faf8f2",
            padding: "10px 20px",
            fontSize: 14,
            cursor: "pointer",
            boxShadow: "4px 4px 0 #ff2d92",
          }}
        >
          reload
        </button>
      </body>
    </html>
  );
}
