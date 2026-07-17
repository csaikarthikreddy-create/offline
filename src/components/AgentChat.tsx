"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import IdentityGate from "./IdentityGate";
import { agentSendAction } from "@/app/actions";
import { SPRING } from "@/lib/motion";
import ErrorStamp from "./ErrorStamp";

/** The primary interface: text the agent a sentence, get a party.
 *  This same chat surface can call every registered tool via the agent. */

interface Turn {
  role: string;
  body: string;
  id: string;
}

const spring = SPRING;

/** render /e/slug mentions as links */
function Linkify({ text }: { text: string }) {
  const parts = text.split(/(\/e\/[a-z0-9-]+)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("/e/") ? (
          <Link key={i} href={p} className="cta-underline font-semibold">
            {p}
          </Link>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

export default function AgentChat({
  joined,
  initialHistory,
  initialInput = "",
}: {
  joined: boolean;
  initialHistory: Turn[];
  /** prefill the box — empty states / category CTAs hand their sentence here */
  initialInput?: string;
}) {
  const [isJoined, setIsJoined] = useState(joined);
  const [turns, setTurns] = useState<Turn[]>(initialHistory);
  const [input, setInput] = useState(initialInput);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  }, [turns, reduced]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = input.trim();
    if (!body || busy) return;
    setInput("");
    setError(null);
    setTurns((t) => [...t, { role: "user", body, id: `local-${Date.now()}` }]);
    setBusy(true);
    // the host's own zone travels with the message, so "9pm" means their 9pm
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const res = await agentSendAction(body, tz);
    setBusy(false);
    if (res.ok) {
      setTurns((t) => [
        ...t,
        { role: "agent", body: res.data!.reply, id: `agent-${Date.now()}` },
      ]);
    } else {
      setError(res.error);
    }
  };

  if (!isJoined) {
    return (
      <div className="border-2 border-ink p-5">
        <p className="mb-4 font-quote italic text-smoke">
          tell me who you are, then text me your plans.
        </p>
        <IdentityGate
          cta="start texting"
          onIdentified={() => setIsJoined(true)}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex max-h-[50dvh] min-h-40 flex-col gap-3 overflow-y-auto border-2 border-ink p-4">
        {turns.length === 0 && (
          <p className="font-quote italic text-smoke">
            <span className="text-ink">✶</span> try: &ldquo;rooftop sundowner
            saturday, 40 people, byob&rdquo;
          </p>
        )}
        {turns.map((t) => (
          <motion.div
            key={t.id}
            initial={reduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={spring}
            className={t.role === "user" ? "self-end text-right" : "self-start"}
          >
            <p className="font-mono text-[10px] tracking-widest text-smoke">
              {t.role === "user" ? "you" : "offline"}
            </p>
            <p
              className={`whitespace-pre-wrap text-sm ${
                t.role === "agent"
                  ? "w-fit bg-butter/60 px-2 py-1.5"
                  : "font-medium"
              }`}
            >
              <Linkify text={t.body} />
            </p>
          </motion.div>
        ))}
        {busy && (
          <p className="animate-pulse font-mono text-xs text-smoke">
            offline is typing…
          </p>
        )}
        <div ref={endRef} />
      </div>
      <ErrorStamp>{error}</ErrorStamp>
      <form onSubmit={send} className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="game night friday, my place, 8 people"
          className="min-w-0 flex-1 border-2 border-ink bg-paper px-3 py-3 text-base outline-none focus:border-pink"
        />
        <button
          disabled={busy}
          className="border-2 border-ink bg-ink px-5 py-3 font-semibold text-paper hover:border-pink hover:bg-pink disabled:opacity-50"
        >
          send
        </button>
      </form>
    </div>
  );
}
