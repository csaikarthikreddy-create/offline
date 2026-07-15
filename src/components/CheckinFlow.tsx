"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import IdentityGate from "./IdentityGate";
import OneShotCTA from "./OneShotCTA";
import { checkinAction } from "@/app/actions";
import ErrorStamp from "./ErrorStamp";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { SPRING } from "@/lib/motion";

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
  const [scanning, setScanning] = useState(false);
  const [slam, setSlam] = useState(false);
  const reduced = useReducedMotion();
  const autoTried = useRef(alreadyCheckedIn);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopScan = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setScanning(false);
  }, []);

  useEffect(() => () => streamRef.current?.getTracks().forEach((t) => t.stop()), []);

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
    // the ceremony: the entry stamp slams down before the ticket settles
    if (!alreadyCheckedIn) {
      setSlam(true);
      try {
        navigator.vibrate?.(60);
      } catch {}
      setTimeout(() => setSlam(false), 1800);
    }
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

  /* in-app scanner: point this phone at the host's screen. we only read the
   * ?t= token out of the QR, so it works no matter what host the QR encodes
   * (localhost in dev, the real domain deployed). jsQR loads lazily. */
  const startScan = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      setScanning(true);
    } catch {
      setError("camera said no ✶ type the door code instead.");
    }
  };

  useEffect(() => {
    if (!scanning) return;
    const video = videoRef.current;
    if (!video || !streamRef.current) return;
    video.srcObject = streamRef.current;
    video.play().catch(() => {});

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    const jsqrModule = import("jsqr");
    let live = true;

    const id = setInterval(async () => {
      if (!live || video.readyState < 2) return;
      // decode at ~480px wide — plenty for a qr, cheap on the main thread
      const scale = Math.min(1, 480 / (video.videoWidth || 480));
      canvas.width = Math.round((video.videoWidth || 480) * scale);
      canvas.height = Math.round((video.videoHeight || 640) * scale);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const jsQR = (await jsqrModule).default;
      const hit = jsQR(img.data, img.width, img.height);
      if (!hit?.data) return;
      const token =
        hit.data.match(/[?&]t=([a-f0-9]{16})/i)?.[1] ??
        (/^[a-f0-9]{16}$/i.test(hit.data.trim()) ? hit.data.trim() : null);
      if (!token) return;
      live = false;
      clearInterval(id);
      stopScan();
      attempt({ token });
    }, 250);

    return () => {
      live = false;
      clearInterval(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanning, stopScan]);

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
        <AnimatePresence>
          {slam && (
            <motion.div
              key="slam"
              initial={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-ink/35 backdrop-blur-[2px]"
              aria-hidden
            >
              <motion.div
                initial={reduced ? false : { scale: 3.2, rotate: -28, opacity: 0 }}
                animate={{ scale: 1, rotate: -9, opacity: 1 }}
                transition={{ ...SPRING, damping: 16 }}
                className="crayon flex h-52 w-52 flex-col items-center justify-center rounded-full border-4 border-dashed border-vermilion bg-paper/85 text-center text-vermilion"
              >
                <span className="font-mono text-[10px] font-bold tracking-[0.3em]">
                  ✶ offline ✶
                </span>
                <span
                  className="text-4xl font-extrabold uppercase leading-none tracking-tight"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  entry
                </span>
                <span className="mt-1 font-mono text-[10px] tracking-widest">
                  {new Date()
                    .toLocaleDateString("en-US", { month: "short", day: "numeric" })
                    .toLowerCase()}
                </span>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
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
              <span className="text-vermilion">✶</span> back to the page
            </p>
            <p className="mt-0.5 text-lg font-bold">head on in</p>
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
        <div>
          <ErrorStamp>{error}</ErrorStamp>
          {doorToken() && (
            <span className="mt-1 block font-mono text-xs text-smoke">
              qr expired? type the door code below.
            </span>
          )}
        </div>
      )}

      {/* option 1 ✶ scan the qr on the host's phone, right from here */}
      {scanning ? (
        <div className="flex flex-col gap-2">
          <div className="relative overflow-hidden border-2 border-ink bg-ink">
            <video
              ref={videoRef}
              playsInline
              muted
              className="aspect-square w-full object-cover"
            />
            {/* viewfinder corners */}
            <div aria-hidden className="pointer-events-none absolute inset-6">
              <div className="absolute left-0 top-0 h-6 w-6 border-l-4 border-t-4 border-paper" />
              <div className="absolute right-0 top-0 h-6 w-6 border-r-4 border-t-4 border-paper" />
              <div className="absolute bottom-0 left-0 h-6 w-6 border-b-4 border-l-4 border-paper" />
              <div className="absolute bottom-0 right-0 h-6 w-6 border-b-4 border-r-4 border-paper" />
            </div>
            <p className="absolute inset-x-0 bottom-2 text-center font-mono text-[10px] tracking-[0.3em] text-paper/80">
              point at the host&apos;s qr
            </p>
          </div>
          <button
            type="button"
            onClick={stopScan}
            className="w-fit font-mono text-xs text-smoke transition-colors hover:text-ink"
          >
            ✕ never mind, i&apos;ll type the code
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={startScan}
          className="group flex w-full items-center justify-between gap-3 border-2 border-ink bg-ink px-3.5 py-3 text-paper shadow-[3px_3px_0_var(--color-butter)] transition-transform hover:-translate-y-0.5"
        >
          <span className="min-w-0 text-left">
            <span className="block font-mono text-[10px] tracking-[0.3em] text-paper/60">
              <span className="text-vermilion">✶</span> fastest way in
            </span>
            <span className="mt-0.5 block text-lg font-bold">
              scan the door qr
            </span>
          </span>
          <span
            aria-hidden
            className="shrink-0 font-mono text-lg text-vermilion transition-transform group-hover:translate-x-1"
          >
            ▣
          </span>
        </button>
      )}

      <p className="text-center font-mono text-[10px] tracking-[0.3em] text-smoke">
        or
      </p>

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
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            className="min-w-0 flex-1 border-2 border-ink bg-paper px-3 py-3 font-mono text-lg tracking-widest outline-none focus:border-vermilion"
          />
          <button className="border-2 border-ink bg-ink px-5 font-semibold text-paper hover:bg-vermilion hover:border-vermilion">
            check in
          </button>
        </div>
      </form>
      <p className="font-quote text-sm italic text-smoke">
        the qr and code are both on the host&apos;s door screen.
      </p>
    </div>
  );
}
