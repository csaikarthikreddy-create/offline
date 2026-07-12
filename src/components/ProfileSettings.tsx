"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateSettingsAction } from "@/app/actions";
import SignOutButton from "./SignOutButton";
import ThemeToggle from "./ThemeToggle";

/** Settings live behind a gear — network taps + linkedin. */
export default function ProfileSettings({
  networkOpen,
  linkedin,
}: {
  networkOpen: boolean;
  linkedin: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [netOn, setNetOn] = useState(networkOpen);
  const [li, setLi] = useState(linkedin ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (patch: {
    networkOpen?: boolean;
    linkedin?: string | null;
  }) => {
    setBusy(true);
    setError(null);
    const res = await updateSettingsAction(patch);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return false;
    }
    router.refresh();
    return true;
  };

  const toggleNetwork = async () => {
    const next = !netOn;
    if (next && !li.trim()) {
      setError("add your linkedin first, then flip it on.");
      return;
    }
    setNetOn(next);
    if (!(await save({ networkOpen: next, linkedin: li.trim() || null }))) {
      setNetOn(!next);
    }
  };

  const saveLinkedin = async () => {
    const ok = await save({
      linkedin: li.trim() || null,
      ...(netOn && !li.trim() ? { networkOpen: false } : {}),
    });
    if (ok && netOn && !li.trim()) setNetOn(false);
  };

  return (
    <div className="relative">
      <button
        aria-label="settings"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`flex h-9 w-9 shrink-0 items-center justify-center border-2 border-ink p-0 transition-colors ${
          open ? "bg-ink text-paper" : "bg-paper text-ink hover:border-flash"
        }`}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden
          className="block shrink-0"
        >
          <path d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7.2 7.2 0 0 0-1.62-.94l-.36-2.54A.48.48 0 0 0 14 2h-4a.48.48 0 0 0-.48.41l-.36 2.54c-.59.24-1.13.55-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22L2.65 8.87a.49.49 0 0 0 .12.61l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94L2.77 14.5a.49.49 0 0 0-.12.61l1.92 3.32c.13.22.4.3.59.22l2.39-.96c.49.39 1.03.71 1.62.94l.36 2.54c.05.24.25.41.48.41h4c.24 0 .44-.17.48-.41l.36-2.54c.59-.24 1.13-.55 1.62-.94l2.39.96c.22.08.46 0 .59-.22l1.92-3.32a.49.49 0 0 0-.12-.61l-2.03-1.58ZM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2Z" />
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-30 w-80 border-2 border-ink bg-paper p-4 shadow-[5px_5px_0_var(--color-butter)]">
          <p className="mb-3 font-mono text-[10px] tracking-[0.25em] text-smoke">
            <span className="text-ink">✶</span> settings
          </p>

          <label className="flex cursor-pointer items-center justify-between gap-4">
              <span>
                <span className="block text-sm font-semibold">
                  open to network taps
                </span>
                <span className="block font-quote text-xs italic text-smoke">
                  at the reveal. mutual yes → swap linkedins.
                </span>
              </span>
              <button
                role="switch"
                aria-checked={netOn}
                disabled={busy}
                onClick={toggleNetwork}
                className={`relative h-7 w-12 shrink-0 border-2 border-ink transition-colors ${
                  netOn ? "bg-flash" : "bg-paper"
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 bg-ink transition-all ${
                    netOn ? "left-6" : "left-0.5"
                  }`}
                />
              </button>
            </label>

            <label className="mt-3 flex flex-col gap-1">
              <span className="font-mono text-[10px] tracking-widest text-smoke">
                linkedin
              </span>
              <div className="flex gap-2">
                <input
                  value={li}
                  onChange={(e) => setLi(e.target.value)}
                  placeholder="linkedin.com/in/you"
                  className="min-w-0 flex-1 border-2 border-ink bg-paper px-2 py-2 font-mono text-xs outline-none focus:border-flash"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={saveLinkedin}
                  className="shrink-0 border-2 border-ink px-2 py-2 font-mono text-[10px] hover:bg-ink hover:text-paper"
                >
                  save
                </button>
              </div>
            </label>

          {error && (
            <p className="mt-3 text-sm text-flash">{error}</p>
          )}

          <div className="mt-4 border-t border-hairline pt-3">
            <ThemeToggle />
          </div>

          <div className="mt-4 border-t border-hairline pt-3">
            <SignOutButton className="w-full border-2 border-ink/40 px-3 py-2 font-mono text-xs tracking-wide text-smoke transition-colors hover:border-ink hover:text-ink" />
          </div>
        </div>
      )}
    </div>
  );
}
