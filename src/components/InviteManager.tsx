"use client";

import { useState } from "react";

/** Host-only tray for a private night. One link, that's it: anyone who has it
 *  can see the page and RSVP; anyone who doesn't gets the locked door. No
 *  per-person list to maintain — you just send the link to your people. */
export default function InviteManager({
  slug,
  inviteKey,
}: {
  slug: string;
  inviteKey: string | null;
}) {
  const [copied, setCopied] = useState(false);

  const link =
    typeof window !== "undefined"
      ? `${window.location.origin}/e/${slug}${inviteKey ? `?k=${inviteKey}` : ""}`
      : `/e/${slug}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      window.prompt("copy this link:", link);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className="flex flex-col gap-3 border-2 border-dashed border-ink/40 bg-paper/50 p-3">
      <p className="font-mono text-[10px] tracking-[0.3em] text-smoke">
        ✶ private night — only you see this
      </p>
      <p className="font-quote text-sm italic leading-relaxed text-smoke">
        this one link is the invite. anyone you send it to can see the page and
        rsvp — anyone who doesn&apos;t have it just sees a locked door.
      </p>

      <div className="flex items-stretch gap-2">
        <code className="min-w-0 flex-1 truncate border-2 border-ink bg-paper px-3 py-2 font-mono text-xs text-ink">
          {link}
        </code>
        <button
          onClick={copy}
          className="whitespace-nowrap border-2 border-ink bg-butter px-3 py-2 font-mono text-xs font-semibold tracking-wide transition-colors hover:bg-ink hover:text-paper"
        >
          {copied ? "copied ✶" : "copy link"}
        </button>
      </div>
    </section>
  );
}
