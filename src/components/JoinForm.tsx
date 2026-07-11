"use client";

import { useState } from "react";
import { joinAction } from "@/app/actions";

/** The zero-wall identity step: name + number, nothing else.
 *  Used inline wherever an anonymous visitor takes their first action. */
export default function JoinForm({
  cta = "that's me",
  onJoined,
}: {
  cta?: string;
  onJoined: (name: string) => void;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await joinAction(name, phone);
    setBusy(false);
    if (res.ok) onJoined(res.data!.name);
    else setError(res.error);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        <span className="font-mono text-xs tracking-widest text-smoke">name</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="sam"
          autoComplete="name"
          className="border-2 border-ink bg-paper px-3 py-3 text-base outline-none focus:border-vermilion"
        />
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
