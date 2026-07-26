"use client";

import { useState } from "react";
import { daypart } from "@/lib/daypart";
import { useRouter } from "next/navigation";
import { cancelEventAction, updateEventAction } from "@/app/actions";
import ErrorStamp from "./ErrorStamp";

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
    about?: string | null;
    visibility?: string;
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
  const [about, setAbout] = useState(current.about ?? "");
  const [visibility, setVisibility] = useState<"open" | "unlisted" | "private">(
    (current.visibility as "open" | "unlisted" | "private") ?? "open",
  );

  const VISIBILITY_CHOICES = [
    { id: "open", label: "open", hint: "on discover + anyone with the link" },
    { id: "unlisted", label: "unlisted", hint: "link only — off discover" },
    { id: "private", label: "private", hint: "invite link only — the key travels with it" },
  ] as const;

  if (canceled)
    return (
      <p className="font-mono text-xs tracking-widest text-smoke">
        <span className="text-ink">✶</span> this {daypart(current.startsAt)} was called off.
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
      about: about.trim() || null,
      visibility,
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
    "border-2 border-ink bg-paper px-3 py-2 font-mono text-sm outline-none focus:border-pink";

  return (
    /* display:contents ✶ the button joins the poster toolbar row;
       the open form wraps to its own full-width line */
    <section className="contents">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`flex-1 whitespace-nowrap border-2 px-2 py-2.5 font-mono text-xs font-semibold tracking-wide transition-colors hover:bg-ink hover:text-paper sm:px-4 sm:text-sm ${
          open ? "border-ink bg-ink text-paper" : "border-ink"
        }`}
      >
        ✎ edit {open ? "▴" : "▾"}
      </button>

      {open && (
        <form onSubmit={save} className="flex basis-full flex-col gap-3 border-l-2 border-ink/30 pl-3">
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
          <label className="flex flex-col gap-1">
            <span className="font-mono text-[10px] tracking-widest text-smoke">
              the fine print ✶ parking, dress code, what to bring (optional)
            </span>
            <textarea
              value={about}
              onChange={(e) => setAbout(e.target.value.slice(0, 500))}
              rows={3}
              placeholder="street parking after 6 ✶ wear something gold ✶ bring a record"
              className={`${field} resize-none leading-relaxed`}
            />
          </label>
          <fieldset className="flex flex-col gap-1">
            <legend className="mb-1 font-mono text-[10px] tracking-widest text-smoke">
              who can see this night
            </legend>
            <div className="flex flex-wrap gap-2">
              {VISIBILITY_CHOICES.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setVisibility(v.id)}
                  title={v.hint}
                  className={`border-2 px-2.5 py-1.5 font-mono text-[10px] transition-transform active:scale-95 ${
                    visibility === v.id
                      ? "border-ink bg-butter/60"
                      : "border-ink/30 hover:border-ink"
                  }`}
                >
                  {v.id === "private" ? "🔒 " : ""}
                  {v.label}
                </button>
              ))}
            </div>
            <p className="font-mono text-[10px] tracking-wide text-smoke">
              {VISIBILITY_CHOICES.find((v) => v.id === visibility)?.hint}
            </p>
          </fieldset>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={busy}
              className="border-2 border-ink bg-ink px-4 py-2 font-mono text-xs text-paper transition-colors hover:bg-pink hover:border-pink disabled:opacity-50"
            >
              {busy ? "saving…" : "save changes"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={callOff}
              className="border-2 border-ink/40 px-4 py-2 font-mono text-xs text-smoke transition-colors hover:border-alarm hover:text-alarm"
            >
              ✕ call it off
            </button>
          </div>
          <ErrorStamp>{error}</ErrorStamp>
        </form>
      )}
    </section>
  );
}
