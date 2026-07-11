"use client";

import { useRouter } from "next/navigation";
import { signOutAction } from "@/app/actions";

/** Clears the session cookie and sends you home. */
export default function SignOutButton({
  className,
  label = "log out →",
}: {
  className?: string;
  label?: string;
}) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={async () => {
        await signOutAction();
        router.push("/");
        router.refresh();
      }}
      className={
        className ??
        "font-mono text-xs text-smoke transition-colors hover:text-ink"
      }
    >
      {label}
    </button>
  );
}
