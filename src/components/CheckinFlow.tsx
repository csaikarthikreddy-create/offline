"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import JoinForm from "./JoinForm";
import { checkinAction } from "@/app/actions";

/** Door flow: arrived via QR (?t=token) → auto check-in.
 *  No QR? Type the host's secret code. Success unlocks the One Shot. */
export default function CheckinFlow({
  slug,
  token,
  joined,
}: {
  slug: string;
  token: string | null;
  joined: boolean;
}) {
  const [isJoined, setIsJoined] = useState(joined);
  const [code, setCode] = useState("");
  const [phase, setPhase] = useState<"idle" | "busy" | "in" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const autoTried = useRef(false);

  const attempt = async (proof: { token?: string; code?: string }) => {
    setPhase("busy");
    setError(null);
    const res = await checkinAction(slug, proof);
    if (res.ok) setPhase("in");
    else {
      setError(res.error);
      setPhase("error");
    }
  };

  // QR path: token in the url + already joined → check in automatically
  useEffect(() => {
    if (isJoined && token && !autoTried.current) {
      autoTried.current = true;
      attempt({ token });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isJoined, token]);

  if (!isJoined)
    return (
      <div className="border-2 border-ink p-5">
        <p className="mb-4 font-quote italic text-smoke">
          you&apos;re at the door — who are you?
        </p>
        <JoinForm cta="check me in" onJoined={() => setIsJoined(true)} />
      </div>
    );

  if (phase === "in")
    return (
      <div className="flex flex-col gap-4">
        <div className="border-4 border-ink p-6 text-center">
          <p className="text-3xl font-extrabold">you&apos;re in.</p>
          <p className="mt-2 font-quote italic text-smoke">
            stub torn. your one shot is loaded.
          </p>
        </div>
        <Link
          href={`/e/${slug}/shot`}
          className="border-4 border-vermilion bg-vermilion px-6 py-4 text-center text-xl font-bold text-paper"
        >
          take it when the moment&apos;s right →
        </Link>
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      {phase === "busy" && (
        <p className="animate-pulse font-mono text-sm text-smoke">
          tearing the stub…
        </p>
      )}
      {error && <p className="text-sm text-vermilion">{error}</p>}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (code.trim()) attempt({ code });
        }}
        className="flex flex-col gap-2"
      >
        <label className="font-mono text-xs tracking-widest text-smoke">
          host&apos;s door code
        </label>
        <div className="flex gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="disco42"
            autoCapitalize="none"
            className="min-w-0 flex-1 border-2 border-ink bg-paper px-3 py-3 font-mono text-lg tracking-widest outline-none focus:border-vermilion"
          />
          <button className="border-2 border-ink bg-ink px-5 font-semibold text-paper hover:bg-vermilion hover:border-vermilion">
            enter
          </button>
        </div>
      </form>
      <p className="font-quote text-sm italic text-smoke">
        or scan the qr on the host&apos;s phone.
      </p>
    </div>
  );
}
