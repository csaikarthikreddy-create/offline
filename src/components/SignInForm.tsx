"use client";

import { useState } from "react";
import { requestOtpAction, signInAction } from "@/app/actions";
import ErrorStamp from "./ErrorStamp";

/** Returning user — phone only. Restores your session; no re-minting.
 *  When OTP_ENFORCE is on, the server asks for a code and we add the step. */
export default function SignInForm({
  cta = "that's me",
  onSignedIn,
}: {
  cta?: string;
  onSignedIn: (name: string) => void;
}) {
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpStage, setOtpStage] = useState(false);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await signInAction(phone, otp.trim() || undefined);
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
    onSignedIn(data.name as string);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        <span className="font-mono text-xs tracking-widest text-smoke">
          your phone
        </span>
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+1 555 010 7788"
          type="tel"
          autoComplete="tel"
          disabled={otpStage}
          className="border-2 border-ink bg-paper px-3 py-3 text-base outline-none focus:border-vermilion disabled:opacity-60"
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
        same number as before. we remember you on this device for a year.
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
