import type { Metadata } from "next";
import StatusScreen, {
  StatusPrimary,
  StatusLink,
} from "@/components/StatusScreen";

export const metadata: Metadata = { title: "lost the thread ✶ offline" };

/** 404 — a dead link, in the product's voice. Every unknown URL lands here
 *  instead of a bare framework page. */
export default function NotFound() {
  return (
    <StatusScreen
      code="404"
      title="lost the thread"
      line="that page went offline. no shame in it."
    >
      <StatusPrimary href="/">back to now</StatusPrimary>
      <StatusLink href="/discover">see what&apos;s on →</StatusLink>
    </StatusScreen>
  );
}
