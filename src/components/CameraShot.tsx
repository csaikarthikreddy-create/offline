"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { shotAction } from "@/app/actions";

/** ONE SHOT. One capture, no retakes, invisible until morning.
 *  getUserMedia → canvas → jpeg data-url → server. The shutter flash
 *  is the screen's single animated moment. */
export default function CameraShot({
  slug,
  alreadyShot,
}: {
  slug: string;
  alreadyShot: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [phase, setPhase] = useState<
    "idle" | "live" | "flash" | "done" | "spent" | "error"
  >(alreadyShot ? "spent" : "idle");
  const [error, setError] = useState<string | null>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    return () => streamRef.current?.getTracks().forEach((t) => t.stop());
  }, []);

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setPhase("live");
    } catch {
      setError("camera said no. check permissions and try again.");
      setPhase("error");
    }
  };

  const capture = async () => {
    const video = videoRef.current;
    if (!video) return;
    setPhase("flash");

    const scale = Math.min(1, 1280 / video.videoWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    canvas.getContext("2d")!.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.82);

    streamRef.current?.getTracks().forEach((t) => t.stop());

    const res = await shotAction(slug, dataUrl);
    if (res.ok) setPhase("done");
    else {
      setError(res.error);
      setPhase("error");
    }
  };

  if (phase === "spent" || phase === "done")
    return (
      <div className="flex flex-col gap-4">
        <motion.div
          initial={reduced ? false : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
          className="border-4 border-ink p-6 text-center"
        >
          <p className="text-2xl font-bold">shot taken.</p>
          <p className="mt-2 font-quote italic text-smoke">
            it&apos;s developing. see it tomorrow morning — phone down, night on.
          </p>
        </motion.div>
        <Link href={`/e/${slug}`} className="cta-underline w-fit font-mono text-sm">
          back to the party →
        </Link>
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      <div className="relative aspect-[3/4] w-full overflow-hidden border-4 border-ink bg-ink">
        <video
          ref={videoRef}
          playsInline
          muted
          className="h-full w-full object-cover"
        />
        {phase === "flash" && (
          <motion.div
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.5, ease: "easeOut" }}
            className="absolute inset-0 bg-paper"
          />
        )}
        {phase === "idle" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-paper">
            <p className="text-xl font-bold">one capture. all night.</p>
            <p className="font-quote italic opacity-80">
              no retakes. no gallery. can&apos;t see it till morning.
            </p>
            <button
              onClick={start}
              className="mt-2 border-2 border-paper px-6 py-3 font-semibold hover:bg-paper hover:text-ink"
            >
              open camera
            </button>
          </div>
        )}
      </div>
      {phase === "live" && (
        <button
          onClick={capture}
          className="border-4 border-vermilion bg-vermilion px-6 py-5 text-xl font-bold text-paper transition-transform active:scale-95"
        >
          take your one shot
        </button>
      )}
      {error && <p className="text-sm text-vermilion">{error}</p>}
    </div>
  );
}
