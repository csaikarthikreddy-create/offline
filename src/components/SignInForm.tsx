"use client";

import { useState } from "react";
import { signInAction } from "@/app/actions";

/** Returning user — phone only. Restores your session; no re-minting. */
export default function SignInForm({
  cta = "that's me",
  onSignedIn,
}: {
  cta?: string;
  onSignedIn: (name: string) => void;
}) {
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await signInAction(phone);
    setBusy(false);
    if (res.ok) onSignedIn(res.data!.name);
    else setError(res.error);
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
          className="border-2 border-ink bg-paper px-3 py-3 text-base outline-none focus:border-vermilion"
        />
      </label>
      <p className="font-quote text-xs italic text-smoke">
        same number as before. we remember you on this device for a year.
      </p>
      {error && <p className="text-sm text-vermilion">{error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="mt-1 border-2 border-ink bg-ink px-4 py-3 font-semibold text-paper transition-colors hover:bg-vermilion hover:border-vermilion disabled:opacity-50"
      >
        {busy ? "one sec…" : cta}
      </button>
    </form>
  );
}
