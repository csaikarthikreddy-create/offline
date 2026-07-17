"use client";

import { useEffect } from "react";
import { captureError } from "@/lib/log";
import StatusScreen, {
  StatusPrimary,
  StatusLink,
} from "@/components/StatusScreen";

/** Route error boundary — catches anything thrown while rendering a page and
 *  shows a recoverable brand card with a retry, instead of a white screen.
 *  `reset()` re-renders the segment; the home door is the safe exit. */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    captureError(error, { where: "route-error-boundary", digest: error.digest });
  }, [error]);

  return (
    <StatusScreen
      code="err"
      title="something tore"
      line="the print smudged on our end — not you. give it another go."
    >
      <StatusPrimary onClick={reset}>try again</StatusPrimary>
      <StatusLink href="/">back to now →</StatusLink>
    </StatusScreen>
  );
}
