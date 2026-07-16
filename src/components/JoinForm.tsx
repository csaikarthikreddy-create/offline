"use client";

import { useState } from "react";
import { joinAction, requestOtpAction } from "@/app/actions";
import { USERNAME_MAX, cleanStem } from "@/lib/usernames";
import ErrorStamp from "./ErrorStamp";

/** Phone + a short name. we compress it into a clean @handle (max 8). */
export default function JoinForm({
  cta = "that's me",
  onJoined,
}: {
  cta?: string;
  onJoined: (name: string) => void;
}) {
  const [hint, setHint] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpStage, setOtpStage] = useState(false);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const preview = cleanStem(hint);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await joinAction(phone, hint, otp.trim() || undefined);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    const data = res.data!;
    if ("otpRequired" in data && data.otpRequired) {
      setOtpStage(true);
      const sent = await requestOtpAction(phone);
      if (sent.ok && sent.data && "devCode" in sent.data && sent.data.devCode) {
        setDevCode(sent.data.devCode);
      }
      return;
    }
    onJoined(data.name as string);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        <span className="font-mono text-xs tracking-widest text-smoke">
          a short name
        </span>
        <div className="flex items-center border-2 border-ink bg-paper focus-within:border-vermilion">
          <span className="pl-3 font-mono text-base text-smoke">@</span>
          <input
            value={hint}
            onChange={(e) =>
              setHint(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, USERNAME_MAX))
            }
            placeholder="tina"
            maxLength={USERNAME_MAX}
            autoComplete="username"
            className="w-full bg-transparent px-1.5 py-3 text-base outline-none"
          />
          <span className="pr-3 font-mono text-[10px] text-smoke">
            {preview.length}/{USERNAME_MAX}
          </span>
        </div>
      </label>
      <label className="flex flex-col gap-1">
        <span className="font-mono text-xs tracking-widest text-smoke">
          phone (only shared with a double yes)
        </span>
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+1 555 010 7788"
          type="tel"
          autoComplete="tel"
          className="border-2 border-ink bg-paper px-3 py-3 text-base outline-none focus:border-vermilion"
        />
      </label>
      {otpStage && (
        <label className="flex flex-col gap-1">
          <span className="font-mono text-xs tracking-widest text-smoke">
            the code we texted you
          </span>
          <input
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="6 digits"
            inputMode="numeric"
            autoComplete="one-time-code"
            className="border-2 border-ink bg-butter/40 px-3 py-3 font-mono text-base tracking-[0.4em] outline-none focus:border-vermilion"
          />
          {devCode && (
            <span className="font-mono text-[10px] text-smoke">
              dev mode ✶ the code is {devCode}
            </span>
          )}
        </label>
      )}
      <p className="font-quote text-xs italic text-smoke">
        type anything ✶ we mint you an @handle and tie it to your number.
        nothing to remember, nothing to curate.{" "}
        <span className="text-ink">✶</span> your face comes later, from a real
        hang.
      </p>
      <ErrorStamp>{error}</ErrorStamp>
      <button
        type="submit"
        disabled={busy}
        className="mt-1 border-2 border-ink bg-ink px-4 py-3 font-semibold text-paper transition-colors hover:bg-vermilion hover:border-vermilion disabled:opacity-50"
      >
        {busy ? "one sec…" : otpStage ? "verify →" : cta}
      </button>
    </form>
  );
}
