"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { cancelEventAction, updateEventAction } from "@/app/actions";

/** Host-only, collapsed by default: fix the details or call it off.
 *  Rescheduling notifies everyone who said yes — no extra step. */
export default function EventEdit({
  slug,
  current,
  canceled,
}: {
  slug: string;
  current: {
    title: string;
    address: string;
    capacity: number;
    startsAt: string; // ISO
  };
  canceled: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState(current.title);
  const [address, setAddress] = useState(current.address);
  const [capacity, setCapacity] = useState(String(current.capacity));
  // datetime-local wants local time without the zone suffix
  const toLocal = (iso: string) => {
    const d = new Date(iso);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  };
  const [when, setWhen] = useState(toLocal(current.startsAt));

  if (canceled)
    return (
      <p className="font-mono text-xs tracking-widest text-smoke">
        <span className="text-ink">✶</span> this night was called off.
      </p>
    );

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await updateEventAction(slug, {
      title: title.trim() || undefined,
      address: address.trim() || undefined,
      capacity: Number(capacity) || undefined,
      startsAt: when ? new Date(when).toISOString() : undefined,
    });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setOpen(false);
    router.refresh();
  };

  const callOff = async () => {
    const reason = window.prompt(
      "calling it off texts everyone who said yes. add a one-line reason? (optional)",
    );
    if (reason === null) return;
    setBusy(true);
    const res = await cancelEventAction(slug, reason || undefined);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    router.refresh();
  };

  const field =
    "border-2 border-ink bg-paper px-3 py-2 font-mono text-sm outline-none focus:border-flash";

  return (
    <section className="flex flex-col gap-3">
      <button
        onClick={() => setOpen((o) => !o)}
        className="cta-underline w-fit font-mono text-[10px] tracking-widest text-smoke"
        aria-expanded={open}
      >
        edit the night {open ? "▴" : "▾"}
      </button>

      {open && (
        <form onSubmit={save} className="flex flex-col gap-3 border-l-2 border-ink/30 pl-3">
          <label className="flex flex-col gap-1">
            <span className="font-mono text-[10px] tracking-widest text-smoke">title</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className={field} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-mono text-[10px] tracking-widest text-smoke">address</span>
            <input value={address} onChange={(e) => setAddress(e.target.value)} className={field} />
          </label>
          <div className="flex flex-wrap gap-3">
            <label className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="font-mono text-[10px] tracking-widest text-smoke">
                when (reschedules notify everyone)
              </span>
              <input
                type="datetime-local"
                value={when}
                onChange={(e) => setWhen(e.target.value)}
                className={field}
              />
            </label>
            <label className="flex w-24 flex-col gap-1">
              <span className="font-mono text-[10px] tracking-widest text-smoke">spots</span>
              <input
                type="number"
                min={2}
                max={500}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className={field}
              />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={busy}
              className="border-2 border-ink bg-ink px-4 py-2 font-mono text-xs text-paper transition-colors hover:bg-flash hover:border-flash disabled:opacity-50"
            >
              {busy ? "saving…" : "save changes"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={callOff}
              className="border-2 border-ink/40 px-4 py-2 font-mono text-xs text-smoke transition-colors hover:border-ink hover:text-ink"
            >
              ✕ call it off
            </button>
          </div>
          {error && <p className="text-sm text-vermilion">{error}</p>}
        </form>
      )}
    </section>
  );
}
