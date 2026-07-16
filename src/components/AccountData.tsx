"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { exportMyDataAction, deleteAccountAction } from "@/app/actions";

/** The data-rights controls the privacy policy promises: export everything,
 *  or delete the account for good. Delete is two-step (type the word) so it
 *  can't be a mis-tap — it wipes hosted events, shots, and connections. */
export default function AccountData({ username }: { username: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const exportData = async () => {
    setBusy(true);
    setErr(null);
    const res = await exportMyDataAction();
    setBusy(false);
    if (!res.ok) {
      setErr(res.error);
      return;
    }
    // hand the visitor their JSON as a download, no server round-trip
    const blob = new Blob([JSON.stringify(res.data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `offline-${username}-data.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const del = async () => {
    setBusy(true);
    setErr(null);
    const res = await deleteAccountAction();
    if (!res.ok) {
      setBusy(false);
      setErr(res.error);
      return;
    }
    router.push("/");
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-2">
      <button
        onClick={exportData}
        disabled={busy}
        className="w-full border-2 border-ink/40 px-3 py-2 text-left font-mono text-xs tracking-wide text-smoke transition-colors hover:border-ink hover:text-ink disabled:opacity-60"
      >
        download my data
      </button>

      {!confirming ? (
        <button
          onClick={() => setConfirming(true)}
          className="w-full border-2 border-alarm/50 px-3 py-2 text-left font-mono text-xs tracking-wide text-alarm transition-colors hover:border-alarm"
        >
          delete my account
        </button>
      ) : (
        <div className="flex flex-col gap-2 border-2 border-alarm bg-paper/80 p-3">
          <p className="font-mono text-[11px] leading-relaxed text-alarm">
            this erases your account, the nights you hosted, your shots, and
            your connections. it can’t be undone. type{" "}
            <strong>delete</strong> to confirm.
          </p>
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder="delete"
            aria-label="type delete to confirm"
            className="border-2 border-ink bg-paper px-2 py-1.5 font-mono text-xs outline-none focus:border-alarm"
          />
          <div className="flex gap-2">
            <button
              onClick={del}
              disabled={busy || typed.trim().toLowerCase() !== "delete"}
              className="flex-1 border-2 border-alarm bg-alarm px-3 py-2 font-mono text-xs text-paper transition-opacity disabled:opacity-40"
            >
              {busy ? "erasing…" : "erase everything"}
            </button>
            <button
              onClick={() => {
                setConfirming(false);
                setTyped("");
              }}
              disabled={busy}
              className="border-2 border-ink/40 px-3 py-2 font-mono text-xs text-smoke hover:border-ink hover:text-ink"
            >
              keep it
            </button>
          </div>
        </div>
      )}

      {err && <p className="font-mono text-xs text-alarm">✶ {err}</p>}
    </div>
  );
}
