"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createInviteAction, revokeInviteAction } from "@/app/actions";
import ErrorStamp from "./ErrorStamp";

export interface InviteRow {
  id: string;
  token: string;
  label: string;
  maxUses: number;
  revoked: boolean;
  redeemedBy: string[]; // usernames, oldest first
}

/** Host-only tray for a private night: mint a named link per person,
 *  watch who redeemed what, kill a leaked one without rotating the rest.
 *  Each link admits its first sign-in and binds to that account. */
export default function InviteManager({
  slug,
  invites,
}: {
  slug: string;
  invites: InviteRow[];
}) {
  const router = useRouter();
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const linkFor = (token: string) =>
    `${window.location.origin}/e/${slug}?i=${token}`;

  const copy = async (inv: InviteRow) => {
    try {
      await navigator.clipboard.writeText(linkFor(inv.token));
    } catch {
      window.prompt("copy this link:", linkFor(inv.token));
    }
    setCopiedId(inv.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const mint = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = label.trim();
    if (!name) return;
    setBusy("mint");
    setError(null);
    const res = await createInviteAction(slug, name);
    setBusy(null);
    if (!res.ok) return setError(res.error);
    setLabel("");
    router.refresh();
  };

  const revoke = async (inv: InviteRow) => {
    if (!window.confirm(`kill "${inv.label}"? that link stops working immediately.`))
      return;
    setBusy(inv.id);
    const res = await revokeInviteAction(slug, inv.id);
    setBusy(null);
    if (!res.ok) return setError(res.error);
    router.refresh();
  };

  const status = (inv: InviteRow) => {
    if (inv.revoked) return "revoked ✕";
    if (inv.redeemedBy.length >= inv.maxUses)
      return `in: ${inv.redeemedBy.join(", ")}`;
    if (inv.redeemedBy.length > 0)
      return `in: ${inv.redeemedBy.join(", ")} · ${inv.maxUses - inv.redeemedBy.length} left`;
    return "unopened";
  };

  return (
    <section className="flex flex-col gap-3 border-2 border-dashed border-ink/40 bg-paper/50 p-3">
      <p className="font-mono text-[10px] tracking-[0.3em] text-smoke">
        ✶ the list — personal invites, only you see this
      </p>
      <p className="font-quote text-sm italic leading-relaxed text-smoke">
        each link is one person&apos;s. it lets the first account through the
        door and locks to them — forwarded on, it&apos;s just a wall.
      </p>

      <form onSubmit={mint} className="flex gap-2">
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value.slice(0, 40))}
          placeholder="who's it for? e.g. maya"
          className="min-w-0 flex-1 border-2 border-ink bg-paper px-3 py-2 font-mono text-xs outline-none focus:border-flash"
        />
        <button
          disabled={busy === "mint" || !label.trim()}
          className="whitespace-nowrap border-2 border-ink bg-butter px-3 py-2 font-mono text-xs tracking-wide transition-colors hover:bg-ink hover:text-paper disabled:opacity-50"
        >
          {busy === "mint" ? "writing…" : "✶ write an invite"}
        </button>
      </form>

      {invites.length > 0 && (
        <ul className="flex flex-col gap-2">
          {invites.map((inv) => (
            <li
              key={inv.id}
              className={`flex flex-wrap items-center gap-x-3 gap-y-1 border-2 px-3 py-2 ${
                inv.revoked ? "border-ink/20 text-smoke" : "border-ink/40"
              }`}
            >
              <span className="font-mono text-xs font-semibold lowercase">
                {inv.label}
              </span>
              <span className="font-mono text-[10px] tracking-wide text-smoke">
                {status(inv)}
              </span>
              <span className="ml-auto flex items-center gap-2">
                {!inv.revoked && (
                  <>
                    <button
                      onClick={() => copy(inv)}
                      className="border-2 border-ink px-2.5 py-1 font-mono text-xs font-semibold transition-colors hover:bg-ink hover:text-paper"
                    >
                      {copiedId === inv.id ? "copied ✶" : "copy link"}
                    </button>
                    <button
                      onClick={() => revoke(inv)}
                      disabled={busy === inv.id}
                      className="border-2 border-ink/40 px-2.5 py-1 font-mono text-xs text-smoke transition-colors hover:border-ink hover:text-ink disabled:opacity-50"
                    >
                      {busy === inv.id ? "killing…" : "revoke"}
                    </button>
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
      <ErrorStamp>{error}</ErrorStamp>
    </section>
  );
}
