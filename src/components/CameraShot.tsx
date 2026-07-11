"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { shotAction } from "@/app/actions";
import { grabPolaroidFrame } from "@/lib/polaroid";

/** ONE SHOT — a disposable camera, not a camera app.
 *  Two presses, one frame: the room first, then the camera flips and you
 *  shoot yourself — the selfie prints as a small inset on the main frame
 *  (both sides of the night, one photo). No retakes, no gallery.
 *  getUserMedia → polaroid-cropped canvas → jpeg → server.
 *  Every phone crops to the same 3∶4 frame you see in the viewfinder. */

/* the sprocket-hole strip that frames the film gate */
function Sprockets() {
  return (
    <div aria-hidden className="flex justify-between px-1 py-1.5">
      {Array.from({ length: 9 }, (_, i) => (
        <div key={i} className="h-3 w-4 rounded-[2px] bg-paper/20" />
      ))}
    </div>
  );
}

export default function CameraShot({
  slug,
  alreadyShot,
}: {
  slug: string;
  alreadyShot: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const roomFrameRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<
    "idle" | "live" | "flash" | "done" | "spent" | "error"
  >(alreadyShot ? "spent" : "idle");
  const [side, setSide] = useState<"room" | "you">("room");
  const [error, setError] = useState<string | null>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    return () => streamRef.current?.getTracks().forEach((t) => t.stop());
  }, []);

  const openCamera = async (facing: "environment" | "user") => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: facing,
        aspectRatio: { ideal: 3 / 4 },
        width: { ideal: 1080 },
        height: { ideal: 1440 },
      },
      audio: false,
    });
    streamRef.current = stream;
    if (videoRef.current) {
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
    }
  };

  const start = async () => {
    try {
      await openCamera("environment");
      setPhase("live");
    } catch {
      setError("camera said no. check permissions and try again.");
      setPhase("error");
    }
  };

  const saveShot = async (composite: string, selfie?: string) => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    const res = await shotAction(slug, composite, selfie);
    if (res.ok) setPhase("done");
    else {
      setError(res.error);
      setPhase("error");
    }
  };

  /* the selfie prints as a small bordered inset, bereal-style — both
   *  frames are already 3∶4 so the inset stays polaroid too */
  const composite = (room: HTMLCanvasElement, selfie: HTMLCanvasElement) => {
    const ctx = room.getContext("2d")!;
    const w = Math.round(room.width * 0.32);
    const h = Math.round(w / (3 / 4));
    const m = Math.round(room.width * 0.03);
    ctx.fillStyle = "#fafafa";
    ctx.fillRect(m - 4, m - 4, w + 8, h + 8);
    ctx.drawImage(selfie, m, m, w, h);
    return room.toDataURL("image/jpeg", 0.82);
  };

  const capture = async () => {
    const video = videoRef.current;
    if (!video) return;
    setPhase("flash");

    if (side === "room") {
      roomFrameRef.current = grabPolaroidFrame(video);
      try {
        await openCamera("user");
        setSide("you");
        setPhase("live");
      } catch {
        // no front camera — the room alone is the shot
        await saveShot(roomFrameRef.current.toDataURL("image/jpeg", 0.82));
      }
      return;
    }

    const selfie = grabPolaroidFrame(video, true);
    const selfieUrl = selfie.toDataURL("image/jpeg", 0.82);
    await saveShot(composite(roomFrameRef.current!, selfie), selfieUrl);
  };

  if (phase === "spent" || phase === "done")
    return (
      <div className="flex flex-col gap-5">
        <motion.div
          initial={reduced ? false : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
          className="border-2 border-paper/30 bg-ink"
        >
          <Sprockets />
          <div className="mx-1 flex aspect-[3/4] flex-col items-center justify-center gap-3 border-2 border-paper/20 bg-[#141414] p-6 text-center">
            <p className="tnum font-mono text-[10px] tracking-[0.3em] text-vermilion">
              frame 01/01 · exposed
            </p>
            <p className="text-3xl font-extrabold">in the can.</p>
            <p className="max-w-[26ch] font-quote italic text-paper/60">
              it&apos;s developing in the dark. see it tomorrow morning.
              phone down, night on.
            </p>
            <motion.p
              animate={reduced ? {} : { opacity: [0.4, 1, 0.4] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="font-mono text-xs text-paper/50"
            >
              developing…
            </motion.p>
          </div>
          <Sprockets />
        </motion.div>
        <Link
          href={`/e/${slug}`}
          className="cta-underline w-fit font-mono text-sm text-paper"
        >
          back to the party →
        </Link>
      </div>
    );

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="w-full border-2 border-paper/30 bg-ink">
        <Sprockets />
        <div className="relative mx-1 aspect-[3/4] overflow-hidden bg-[#141414]">
          <video
            ref={videoRef}
            playsInline
            muted
            className="h-full w-full object-cover"
            style={side === "you" ? { transform: "scaleX(-1)" } : undefined}
          />

          {/* viewfinder furniture */}
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="absolute left-3 top-3 h-7 w-7 border-l-2 border-t-2 border-paper/70" />
            <div className="absolute right-3 top-3 h-7 w-7 border-r-2 border-t-2 border-paper/70" />
            <div className="absolute bottom-3 left-3 h-7 w-7 border-b-2 border-l-2 border-paper/70" />
            <div className="absolute bottom-3 right-3 h-7 w-7 border-b-2 border-r-2 border-paper/70" />
            <div className="absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-paper/50" />
            <p className="tnum absolute left-3 top-1/2 -translate-y-1/2 font-mono text-[10px] tracking-[0.3em] text-vermilion [writing-mode:vertical-rl]">
              {side === "room" ? "the room · 1/2" : "now you · 2/2"}
            </p>
            <p className="absolute bottom-3 left-1/2 -translate-x-1/2 font-mono text-[9px] tracking-[0.3em] text-paper/60">
              no retakes · no gallery · dev 8am
            </p>
          </div>

          {phase === "flash" && (
            <motion.div
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              transition={{ duration: reduced ? 0 : 0.5, ease: "easeOut" }}
              className="absolute inset-0 bg-paper"
            />
          )}

          {phase === "idle" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-ink/80 p-6 text-center">
              <p className="text-2xl font-extrabold">one capture. all night.</p>
              <p className="font-quote italic text-paper/60">
                the room, then you. both sides print on one frame.
                no retakes. can&apos;t see it till morning.
              </p>
              <button
                onClick={start}
                className="mt-2 border-2 border-paper px-6 py-3 font-semibold transition-colors hover:bg-paper hover:text-ink"
              >
                wind the film →
              </button>
            </div>
          )}
        </div>
        <Sprockets />
      </div>

      {phase === "live" && (
        <button
          onClick={capture}
          aria-label="take your one shot"
          className="group flex h-24 w-24 items-center justify-center rounded-full border-4 border-paper/60 transition-transform active:scale-90"
        >
          <span className="block h-16 w-16 rounded-full bg-vermilion transition-colors group-hover:bg-[#ff5eb8]" />
        </button>
      )}
      {phase === "live" && (
        <p className="font-mono text-[10px] tracking-[0.3em] text-paper/50">
          {side === "room" ? "the room first. mean it." : "your turn. smile."}
        </p>
      )}
      {error && <p className="text-sm text-vermilion">{error}</p>}
    </div>
  );
}
