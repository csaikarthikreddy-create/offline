"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import IdentityGate from "./IdentityGate";
import { knockAction } from "@/app/actions";

/** Door flow: scan QR / type code → knock. Host must stamp you in person.
 *  Polls until stamped, then unlocks the one shot. */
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
  const [phase, setPhase] = useState<
    "idle" | "busy" | "waiting" | "in" | "error"
  >("idle");
  const [error, setError] = useState<string | null>(null);
  const autoTried = useRef(false);

  const attempt = async (proof: { token?: string; code?: string }) => {
    setPhase("busy");
    setError(null);
    const res = await knockAction(slug, proof);
    if (!res.ok) {
      setError(res.error);
      setPhase("error");
      return;
    }
    if (res.data?.checkedIn) setPhase("in");
    else setPhase("waiting");
  };

  // QR path: token in the url + already joined → knock (not auto-admit)
  useEffect(() => {
    if (isJoined && token && !autoTried.current) {
      autoTried.current = true;
      attempt({ token });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isJoined, token]);

  // while waiting for the host stamp, poll live state
  useEffect(() => {
    if (phase !== "waiting") return;
    let alive = true;
    const tick = async () => {
      const res = await fetch(`/api/events/${slug}/state`, { cache: "no-store" });
      if (!alive || !res.ok) return;
      const data = await res.json();
      if (data.me?.checkedIn) setPhase("in");
      else if (!data.me?.knocking) {
        // knock went cold — back to idle so they can re-scan
        setError("knock went cold. scan the qr again");
        setPhase("error");
      }
    };
    tick();
    const id = setInterval(tick, 2000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [phase, slug]);

  if (!isJoined)
    return (
      <div className="border-2 border-ink p-5">
        <p className="mb-4 font-quote italic text-smoke">
          you&apos;re at the door. who are you?
        </p>
        <IdentityGate cta="check me in" onIdentified={() => setIsJoined(true)} />
      </div>
    );

  if (phase === "in")
    return (
      <div className="flex flex-col gap-4">
        <div className="border-4 border-ink p-6 text-center">
          <p className="text-3xl font-extrabold">you&apos;re in.</p>
          <p className="mt-2 font-quote italic text-smoke">
            stamped. your one shot is loaded.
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

  if (phase === "waiting")
    return (
      <div className="border-4 border-ink p-6 text-center">
        <p className="font-mono text-[10px] tracking-[0.3em] text-smoke">
          <span className="text-ink">✶</span> knocking
        </p>
        <p className="mt-2 text-3xl font-extrabold">show your face</p>
        <p className="mt-2 font-quote italic text-smoke">
          the host stamps you in. stay put — this only works if you&apos;re
          actually here.
        </p>
        <p className="mt-4 animate-pulse font-mono text-xs tracking-widest text-smoke">
          waiting for the stamp…
        </p>
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      {phase === "busy" && (
        <p className="animate-pulse font-mono text-sm text-smoke">
          knocking…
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
            knock
          </button>
        </div>
      </form>
      <p className="font-quote text-sm italic text-smoke">
        or scan the qr on the host&apos;s phone — then wait for their stamp.
      </p>
    </div>
  );
}
