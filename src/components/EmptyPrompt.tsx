"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** Empty states are supply surfaces — instead of copy that describes the
 *  fix ("one sentence fixes that"), this IS the sentence box. Whatever the
 *  visitor types rides to the home agent, prefilled and ready to send. */
export default function EmptyPrompt({
  hint,
  placeholder = "tacos at mine, friday 7pm…",
}: {
  /** the one line of empty-state voice above the box */
  hint: string;
  placeholder?: string;
}) {
  const router = useRouter();
  const [text, setText] = useState("");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const say = text.trim();
        router.push(say ? `/?say=${encodeURIComponent(say)}` : "/");
      }}
      className="flex flex-col gap-2.5"
    >
      <p className="font-quote italic text-smoke">{hint}</p>
      <div className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={placeholder}
          aria-label="describe your plan"
          className="min-w-0 flex-1 border-2 border-ink bg-paper px-3 py-2 text-sm outline-none placeholder:text-smoke/60 focus:border-flash"
        />
        <button className="border-2 border-ink bg-ink px-4 py-2 font-mono text-sm text-paper transition-colors hover:border-pink hover:bg-pink hover:text-night">
          text it →
        </button>
      </div>
    </form>
  );
}
