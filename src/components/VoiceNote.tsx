"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

/** The voice-note cover — the host's ~8 seconds of "hey, come friday, bring
 *  nothing" playing right on the invite. Guests get one warm play button;
 *  the host gets record / re-take / take-down. No waveform theatre — five
 *  bars that dance while it plays. */

const MAX_MS = 9_000;

function Bars({ on }: { on: boolean }) {
  return (
    <span className="flex h-4 items-end gap-[3px]" aria-hidden>
      {[0.5, 0.9, 0.7, 1, 0.6].map((h, i) => (
        <span
          key={i}
          className={`w-[3px] bg-current ${on ? "voice-bar" : ""}`}
          style={{
            height: `${h * 100}%`,
            animationDelay: `${i * 0.13}s`,
            ...(on ? {} : { height: "30%" }),
          }}
        />
      ))}
      <style>{`
        @keyframes voiceBar { 0%,100% { transform: scaleY(0.3); } 50% { transform: scaleY(1); } }
        .voice-bar { animation: voiceBar 0.8s ease-in-out infinite; transform-origin: bottom; }
        @media (prefers-reduced-motion: reduce) { .voice-bar { animation: none; } }
      `}</style>
    </span>
  );
}

export default function VoiceNote({
  slug,
  isHost,
  hasVoice,
  hostName,
}: {
  slug: string;
  isHost: boolean;
  hasVoice: boolean;
  hostName: string;
}) {
  const router = useRouter();
  const [playing, setPlaying] = useState(false);
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exists, setExists] = useState(hasVoice);
  const [v, setV] = useState(0); // cache-buster after a re-take
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const stopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      if (stopTimer.current) clearTimeout(stopTimer.current);
      recRef.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const play = () => {
    if (playing) {
      audioRef.current?.pause();
      setPlaying(false);
      return;
    }
    const a = new Audio(`/api/events/${slug}/voice${v ? `?v=${v}` : ""}`);
    audioRef.current = a;
    a.onended = () => setPlaying(false);
    a.onerror = () => {
      setPlaying(false);
      setExists(false);
    };
    a.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  };

  const record = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : MediaRecorder.isTypeSupported("audio/mp4")
          ? "audio/mp4"
          : "";
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      recRef.current = rec;
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
        if (blob.size < 1000) return; // a misfire, not a message
        setBusy(true);
        const res = await fetch(`/api/events/${slug}/voice`, {
          method: "POST",
          headers: { "content-type": blob.type },
          body: blob,
        });
        setBusy(false);
        if (!res.ok) {
          setError((await res.json()).error ?? "couldn't save that");
          return;
        }
        setExists(true);
        setV(Date.now());
        router.refresh();
      };
      rec.start();
      setRecording(true);
      // hard stop at ~9s — a voice note, not a podcast
      stopTimer.current = setTimeout(() => rec.state === "recording" && rec.stop(), MAX_MS);
    } catch {
      setError("mic said no — check permissions");
    }
  };

  const stop = () => {
    if (stopTimer.current) clearTimeout(stopTimer.current);
    if (recRef.current?.state === "recording") recRef.current.stop();
  };

  const remove = async () => {
    setBusy(true);
    const res = await fetch(`/api/events/${slug}/voice`, { method: "DELETE" });
    setBusy(false);
    if (!res.ok) return setError("couldn't take it down");
    setExists(false);
    router.refresh();
  };

  // nothing recorded + not the host → nothing to show
  if (!exists && !isHost) return null;

  return (
    <div className="flex flex-col gap-2">
      {exists && (
        <button
          onClick={play}
          className={`flex items-center gap-3 border-2 border-ink px-3 py-2.5 text-left transition-colors ${
            playing ? "bg-butter" : "bg-paper hover:bg-butter/60"
          }`}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-ink bg-ink text-paper">
            {playing ? "❚❚" : "▶"}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-ink">
              ✶ a note from @{hostName}
            </span>
            <span className="block font-quote text-xs italic text-smoke">
              {playing ? "playing…" : "tap to hear it in their voice"}
            </span>
          </span>
          <span className={playing ? "text-flash" : "text-smoke"}>
            <Bars on={playing} />
          </span>
        </button>
      )}

      {isHost && (
        <div className="flex flex-wrap items-center gap-2">
          {recording ? (
            <button
              onClick={stop}
              className="flex items-center gap-2 border-2 border-alarm bg-alarm/10 px-3 py-2 font-mono text-xs font-semibold text-alarm"
            >
              <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-alarm" />
              recording… tap to stop
            </button>
          ) : (
            <button
              onClick={record}
              disabled={busy}
              className="border-2 border-ink px-3 py-2 font-mono text-xs font-semibold tracking-wide transition-colors hover:bg-ink hover:text-paper disabled:opacity-50"
            >
              {busy ? "saving…" : exists ? "🎙 re-take the note" : "🎙 record a voice note"}
            </button>
          )}
          {exists && !recording && (
            <button
              onClick={remove}
              disabled={busy}
              className="border-2 border-ink/40 px-3 py-2 font-mono text-xs text-smoke transition-colors hover:border-ink hover:text-ink disabled:opacity-50"
            >
              take it down
            </button>
          )}
          {!exists && !recording && (
            <span className="font-quote text-[11px] italic text-smoke">
              ~8 seconds ✶ &quot;hey, come friday, bring nothing&quot; beats any graphic
            </span>
          )}
        </div>
      )}
      {error && (
        <p className="font-mono text-[11px] text-alarm">✕ {error}</p>
      )}
    </div>
  );
}
