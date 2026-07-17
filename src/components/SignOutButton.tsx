"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { signOutAction } from "@/app/actions";

/** Clears the session cookie and sends you home. Two taps: auth is
 *  phone-based, so an accidental thumb at the end of a scroll shouldn't
 *  cost an OTP round-trip to get back in. */
export default function SignOutButton({
  className,
  label = "log out →",
}: {
  className?: string;
  label?: string;
}) {
  const router = useRouter();
  const [arming, setArming] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return (
    <button
      type="button"
      onClick={async () => {
        if (!arming) {
          setArming(true);
          timer.current = setTimeout(() => setArming(false), 3000);
          return;
        }
        if (timer.current) clearTimeout(timer.current);
        await signOutAction();
        router.push("/");
        router.refresh();
      }}
      className={
        className ??
        "font-mono text-xs text-smoke transition-colors hover:text-ink"
      }
    >
      {arming ? "sure? tap again ✶" : label}
    </button>
  );
}
