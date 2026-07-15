"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { shotNoteAction } from "@/app/actions";
import { grabPolaroidFrame } from "@/lib/polaroid";
import { SPRING } from "@/lib/motion";
import ErrorStamp from "./ErrorStamp";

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
        <div key={i} className="h-3 w-4 rounded-[2px] bg-flash/40" />
      ))}
    </div>
  );
}

const filmGate =
  "w-full border-2 border-flash bg-ink shadow-[4px_4px_0_var(--color-flash)]";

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
  const [note, setNote] = useState("");
  const [noteState, setNoteState] = useState<"idle" | "saving" | "signed">("idle");
  const reduced = useReducedMotion();
  const router = useRouter();

  useEffect(() => {
    return () => streamRef.current?.getTracks().forEach((t) => t.stop());
  }, []);

  // shot's in the can → walk them back to the room on their own. the door
  // holds while they're writing the dedication; signing leaves right away.
  useEffect(() => {
    if (phase !== "done" || noteState === "saving") return;
    if (noteState !== "signed" && note.trim()) return; // mid-dedication
    const t = setTimeout(
      () => router.push(`/e/${slug}`),
      noteState === "signed" ? 1600 : 5000,
    );
    return () => clearTimeout(t);
  }, [phase, noteState, note, router, slug]);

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

  /* upload as multipart blobs — server actions choke on phone-sized jpegs
   * (base64 inflation × the 4mb action body limit) and fail with no error.
   * frames are held for a retry so a flaky connection can't eat the shot. */
  const lastShot = useRef<{ composite: string; selfie?: string } | null>(null);

  const saveShot = async (composite: string, selfie?: string) => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    lastShot.current = { composite, selfie };
    setPhase("flash");
    setError(null);
    try {
      const fd = new FormData();
      fd.append("shot", await (await fetch(composite)).blob());
      if (selfie) fd.append("selfie", await (await fetch(selfie)).blob());
      const res = await fetch(`/api/events/${slug}/shot`, {
        method: "POST",
        body: fd,
      });
      const json = await res.json().catch(() => ({}) as { error?: string });
      if (!res.ok)
        throw new Error(json.error ?? "the shot didn't land — send it again");
      lastShot.current = null;
      setPhase("done");
    } catch (e) {
      setError((e as Error).message);
      setPhase("error");
    }
  };

  const retryShot = () => {
    if (lastShot.current)
      saveShot(lastShot.current.composite, lastShot.current.selfie);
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
          transition={SPRING}
          className={filmGate}
        >
          <Sprockets />
          <div className="mx-1 flex aspect-[3/4] flex-col items-center justify-center gap-3 border-2 border-flash/30 bg-[#141414] p-6 text-center">
            <p className="tnum font-mono text-[10px] tracking-[0.3em] text-vermilion">
              frame 01/01 · exposed
            </p>
            <p className="text-3xl font-extrabold">in the can.</p>
            <p className="max-w-[26ch] font-quote italic text-paper/60">
              it&apos;s developing in the dark. see it in 12 hours.
              phone down, night on.
            </p>
            <motion.p
              animate={reduced ? {} : { opacity: [0.4, 1, 0.4] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="font-mono text-xs text-paper/50"
            >
              developing…
            </motion.p>

            {/* the dedication ✶ one handwritten line, printed on the film band */}
            {phase === "done" && noteState !== "signed" && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!note.trim()) return;
                  setNoteState("saving");
                  const res = await shotNoteAction(slug, note);
                  if (res.ok) setNoteState("signed");
                  else {
                    setError(res.error);
                    setNoteState("idle");
                  }
                }}
                className="flex w-full max-w-[24rem] items-center gap-2"
              >
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value.slice(0, 48))}
                  placeholder="sign it ✶ one line for the album (optional)"
                  maxLength={48}
                  className="min-w-0 flex-1 border-2 border-flash/40 bg-transparent px-3 py-2 text-center font-hand text-lg text-paper outline-none placeholder:font-mono placeholder:text-[10px] placeholder:tracking-widest placeholder:text-paper/40 focus:border-flash"
                />
                <button
                  disabled={noteState === "saving" || !note.trim()}
                  className="border-2 border-flash/60 px-3 py-2 font-mono text-xs text-paper transition-colors hover:bg-flash disabled:opacity-40"
                >
                  {noteState === "saving" ? "…" : "sign"}
                </button>
              </form>
            )}
            {noteState === "signed" && (
              <p className="font-hand text-xl text-butter">
                &ldquo;{note}&rdquo; ✶ printed on the band
              </p>
            )}
          </div>
          <Sprockets />
        </motion.div>
        <Link
          href={`/e/${slug}`}
          className="cta-underline w-fit font-mono text-sm text-paper"
        >
          {phase === "done"
            ? "taking you back to the room →"
            : "back to the room →"}
        </Link>
      </div>
    );

  return (
    <div className="flex flex-col items-center gap-5">
      {/* the gate is capped to the SMALL viewport height so the whole rig —
        * frame + shutter — stays on screen even with a mobile browser's
        * toolbars expanded, on every phone. svh never lies upward. */}
      <div
        className={filmGate}
        style={{ maxWidth: "min(100%, calc((100svh - 16rem) * 0.75))" }}
      >
        <Sprockets />
        <div className="relative mx-1 aspect-[3/4] overflow-hidden border-2 border-flash/30 bg-[#141414]">
          <video
            ref={videoRef}
            playsInline
            muted
            className="h-full w-full object-cover"
            style={side === "you" ? { transform: "scaleX(-1)" } : undefined}
          />

          {/* viewfinder furniture */}
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="absolute left-3 top-3 h-7 w-7 border-l-2 border-t-2 border-flash/70" />
            <div className="absolute right-3 top-3 h-7 w-7 border-r-2 border-t-2 border-flash/70" />
            <div className="absolute bottom-3 left-3 h-7 w-7 border-b-2 border-l-2 border-flash/70" />
            <div className="absolute bottom-3 right-3 h-7 w-7 border-b-2 border-r-2 border-flash/70" />
            <div className="absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-flash/50" />
            <p className="tnum absolute left-3 top-1/2 -translate-y-1/2 font-mono text-[10px] tracking-[0.3em] text-vermilion [writing-mode:vertical-rl]">
              {side === "room" ? "the room · 1/2" : "now you · 2/2"}
            </p>
          </div>

          {/* the shutter lives inside the viewfinder, camera-app style —
            * if you can see the frame, you can press the button */}
          {phase === "live" && (
            <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 bg-linear-to-t from-ink/80 via-ink/40 to-transparent pb-4 pt-10">
              <p className="font-mono text-[10px] tracking-[0.3em] text-paper/70">
                {side === "room"
                  ? "the room first. you only get one."
                  : "now you. one frame, no retakes."}
              </p>
              <button
                onClick={capture}
                aria-label="take your one shot"
                className="group flex h-20 w-20 items-center justify-center rounded-full border-4 border-paper/90 transition-transform active:scale-90"
              >
                <span className="block h-14 w-14 rounded-full bg-vermilion transition-colors group-hover:bg-[#ff5eb8]" />
              </button>
            </div>
          )}

          {phase === "flash" && (
            <motion.div
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              transition={{ duration: reduced ? 0 : 0.5, ease: "easeOut" }}
              className="absolute inset-0 bg-paper"
            />
          )}

          {phase === "idle" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-ink/90 p-6 text-center">
              <button
                onClick={start}
                className="group w-full max-w-[17rem] border-2 border-paper bg-paper px-4 py-3 text-ink shadow-[3px_3px_0_var(--color-flash)] transition-transform hover:-translate-y-0.5 active:scale-[0.99]"
              >
                <span className="block font-mono text-[10px] tracking-[0.3em] text-smoke">
                  <span className="text-ink">✶</span> one exposure ·{" "}
                  <span className="tnum">01/01</span>
                </span>
                <span className="mt-1.5 flex items-center justify-between gap-2">
                  <span className="text-lg font-bold">load the film</span>
                  <span className="font-mono text-vermilion transition-transform group-hover:translate-x-0.5">
                    →
                  </span>
                </span>
              </button>
              <p className="font-mono text-[10px] tracking-[0.3em] text-paper/50">
                the room, then you · no retakes
              </p>
            </div>
          )}
        </div>
        <Sprockets />
      </div>

      {phase === "live" && (
        <p className="font-mono text-[10px] tracking-[0.3em] text-paper/50">
          no retakes · no gallery · develops in 12h
        </p>
      )}
      {error && (
        <div className="flex flex-col items-center gap-2">
          <ErrorStamp>{error}</ErrorStamp>
          {phase === "error" && lastShot.current && (
            /* the frame survived — only the upload failed */
            <button
              onClick={retryShot}
              className="border-2 border-flash px-4 py-2 font-mono text-xs text-paper transition-colors hover:bg-flash"
            >
              ↻ send it again
            </button>
          )}
        </div>
      )}
    </div>
  );
}
