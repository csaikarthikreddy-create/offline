"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import IdentityGate from "./IdentityGate";
import OneShotCTA from "./OneShotCTA";
import { checkinAction } from "@/app/actions";

const tokenKey = (slug: string) => `checkin:${slug}:t`;

/** Door flow: scan QR / type code → checked in. One shot is optional — now or later. */
export default function CheckinFlow({
  slug,
  joined,
  checkedIn: alreadyCheckedIn = false,
  tookShot = false,
}: {
  slug: string;
  joined: boolean;
  checkedIn?: boolean;
  tookShot?: boolean;
}) {
  const searchParams = useSearchParams();
  const [isJoined, setIsJoined] = useState(joined);
  const [code, setCode] = useState("");
  const [phase, setPhase] = useState<"idle" | "busy" | "in" | "error">(
    alreadyCheckedIn ? "in" : "idle",
  );
  const [error, setError] = useState<string | null>(null);
  const autoTried = useRef(alreadyCheckedIn);

  const doorToken = useCallback(() => {
    const fromUrl = searchParams.get("t");
    if (fromUrl) return fromUrl;
    if (typeof window !== "undefined")
      return sessionStorage.getItem(tokenKey(slug));
    return null;
  }, [searchParams, slug]);

  // Keep QR token through sign-in (URL may change, token may age a few minutes)
  useEffect(() => {
    const t = searchParams.get("t");
    if (t) sessionStorage.setItem(tokenKey(slug), t);
  }, [searchParams, slug]);

  const attempt = async (proof: { token?: string; code?: string }) => {
    setPhase("busy");
    setError(null);
    const res = await checkinAction(slug, proof);
    if (!res.ok) {
      setError(res.error);
      setPhase(alreadyCheckedIn ? "in" : "error");
      return;
    }
    sessionStorage.removeItem(tokenKey(slug));
    setPhase("in");
  };

  // QR path: token in url (or session) + already joined → check in
  useEffect(() => {
    if (!isJoined || autoTried.current) return;
    const token = doorToken();
    if (!token) return;
    autoTried.current = true;
    attempt({ token });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isJoined, doorToken]);

  if (!isJoined)
    return (
      <div className="border-2 border-ink p-4">
        <p className="mb-4 font-quote italic text-smoke">
          you&apos;re at the door. who are you?
        </p>
        <IdentityGate cta="check me in" onIdentified={() => setIsJoined(true)} />
      </div>
    );

  if (phase === "in")
    return (
      <div className="flex flex-col gap-3">
        <div className="border-2 border-ink px-4 py-3 text-center">
          <p className="font-mono text-[10px] tracking-[0.3em] text-smoke">
            <span className="text-ink">✶</span> entry stamped
          </p>
          <p className="mt-1.5 text-2xl font-extrabold">you&apos;re in.</p>
          <p className="mt-1.5 font-quote text-sm italic text-smoke">
            {tookShot
              ? "checked in. your shot's already in the can."
              : "checked in. one shot's loaded whenever you're ready."}
          </p>
        </div>

        <Link
          href={`/e/${slug}`}
          className="group flex items-center justify-between gap-3 border-2 border-ink bg-ink px-3.5 py-3 text-paper shadow-[3px_3px_0_var(--color-butter)] transition-transform hover:-translate-y-0.5"
        >
          <div className="min-w-0 text-left">
            <p className="font-mono text-[10px] tracking-[0.3em] text-paper/60">
              <span className="text-vermilion">✶</span> back to the night
            </p>
            <p className="mt-0.5 text-lg font-bold">head to the party</p>
          </div>
          <span className="shrink-0 font-mono text-lg text-vermilion transition-transform group-hover:translate-x-1">
            →
          </span>
        </Link>

        {!tookShot && (
          <>
            <p className="text-center font-mono text-[10px] tracking-[0.3em] text-smoke">
              or take it now
            </p>
            <OneShotCTA slug={slug} />
          </>
        )}
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      {phase === "busy" && (
        <p className="animate-pulse font-mono text-sm text-smoke">
          checking you in…
        </p>
      )}
      {error && (
        <p className="text-sm text-vermilion">
          {error}
          {doorToken() && (
            <span className="block mt-1 text-smoke">
              qr expired? type the door code below.
            </span>
          )}
        </p>
      )}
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
            check in
          </button>
        </div>
      </form>
      <p className="font-quote text-sm italic text-smoke">
        or scan the qr on the host&apos;s phone.
      </p>
    </div>
  );
}
