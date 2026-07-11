"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, AnimatePresence } from "motion/react";
import Link from "next/link";
import JoinForm from "./JoinForm";
import ScratchCard from "./ScratchCard";
import {
  rsvpAction,
  scratchAction,
  chatSendAction,
  stillInAction,
  revealNowAction,
} from "@/app/actions";

/** Everything live on the event page: counter, the 3 RSVP buttons,
 *  № card + scratch-off, lineup, group chat, host controls.
 *  Polls /api/events/[slug]/state; every mutation is a server action
 *  that calls the same service the agent tools call. */

interface LiveState {
  title: string;
  startsAt: string;
  capacity: number;
  spotsTaken: number;
  revealed: boolean;
  isHost: boolean;
  me: {
    status: string;
    guestNumber: number;
    scratched: boolean;
    checkedIn: boolean;
    tookShot: boolean;
  } | null;
  lineup: { name: string; guestNumber: number; status: string }[];
  messages: {
    id: string;
    from: string;
    isAgent: boolean;
    kind: string;
    body: string;
  }[];
}

const spring = { type: "spring" as const, stiffness: 300, damping: 20 };
const pad = (n: number) => String(n).padStart(3, "0");

export default function EventLive({
  slug,
  joined,
}: {
  slug: string;
  joined: boolean;
}) {
  const [state, setState] = useState<LiveState | null>(null);
  const [isJoined, setIsJoined] = useState(joined);
  const [pendingStatus, setPendingStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState("");
  const reduced = useReducedMotion();
  const chatEnd = useRef<HTMLDivElement>(null);

  const refresh = useCallback(async () => {
    const res = await fetch(`/api/events/${slug}/state`, { cache: "no-store" });
    if (res.ok) setState(await res.json());
  }, [slug]);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 4000);
    return () => clearInterval(id);
  }, [refresh]);

  const doRsvp = async (status: "in" | "manifesting" | "not_perceived") => {
    if (!isJoined) {
      setPendingStatus(status);
      return;
    }
    setError(null);
    const res = await rsvpAction(slug, status);
    if (!res.ok) setError(res.error);
    await refresh();
  };

  const sendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = chatInput.trim();
    if (!body) return;
    setChatInput("");
    await chatSendAction(slug, body);
    await refresh();
    chatEnd.current?.scrollIntoView({ behavior: "smooth" });
  };

  if (!state)
    return (
      <div className="animate-pulse py-8 font-mono text-sm text-smoke">
        loading the lineup…
      </div>
    );

  const spotsLeft = Math.max(0, state.capacity - state.spotsTaken);
  const me = state.me;

  return (
    <div className="flex flex-col gap-10">
      {/* live counter */}
      <p className="tnum font-mono text-sm tracking-widest text-smoke">
        {spotsLeft > 0 ? `${spotsLeft} of ${state.capacity} spots left` : "full."}
      </p>

      {/* rsvp — three buttons, that's the whole form */}
      {!me || me.status === "not_perceived" ? (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <button
              onClick={() => doRsvp("in")}
              className="border-2 border-ink bg-ink px-4 py-4 font-bold text-paper transition-colors hover:border-vermilion hover:bg-vermilion"
            >
              i&apos;m in
            </button>
            <button
              onClick={() => doRsvp("manifesting")}
              className="border-2 border-ink px-4 py-4 font-semibold transition-colors hover:text-vermilion"
            >
              manifesting
            </button>
            <button
              onClick={() => doRsvp("not_perceived")}
              className="border-2 border-hairline px-4 py-4 text-smoke transition-colors hover:border-ink"
            >
              do not perceive me
            </button>
          </div>
          {pendingStatus && !isJoined && (
            <div className="border-2 border-ink p-4">
              <p className="mb-3 font-mono text-xs tracking-widest text-smoke">
                one step — who are you?
              </p>
              <JoinForm
                cta={
                  pendingStatus === "in" ? "lock my spot" : "noted, that's me"
                }
                onJoined={async () => {
                  setIsJoined(true);
                  const s = pendingStatus as "in" | "manifesting" | "not_perceived";
                  setPendingStatus(null);
                  const res = await rsvpAction(slug, s);
                  if (!res.ok) setError(res.error);
                  await refresh();
                }}
              />
            </div>
          )}
          {error && <p className="text-sm text-vermilion">{error}</p>}
        </div>
      ) : (
        /* the № card — screenshot bait, stamped in with one spring */
        <div className="flex flex-col gap-4">
          <motion.div
            initial={reduced ? false : { scale: 1.5, rotate: -7, opacity: 0 }}
            animate={{ scale: 1, rotate: -1.5, opacity: 1 }}
            transition={spring}
            className="w-fit border-4 border-ink bg-paper px-6 py-4"
          >
            <p className="font-mono text-xs tracking-widest text-smoke">
              {me.status === "in" ? "you're in" : "manifesting"}
            </p>
            <p className="tnum font-mono text-4xl font-bold">
              № {pad(me.guestNumber)}
              <span className="text-lg text-smoke">/{state.capacity}</span>
            </p>
          </motion.div>

          {me.status === "in" && (
            <ScratchCard
              fetchAddress={async () => {
                const res = await scratchAction(slug);
                return res.ok ? res.data!.address : null;
              }}
            />
          )}

          <div className="flex flex-wrap gap-4 font-mono text-sm">
            {me.status !== "in" && (
              <button onClick={() => doRsvp("in")} className="cta-underline">
                upgrade to i&apos;m in
              </button>
            )}
            {me.checkedIn && !me.tookShot && !state.revealed && (
              <Link href={`/e/${slug}/shot`} className="cta-underline">
                take your one shot →
              </Link>
            )}
            {!me.checkedIn && (
              <Link href={`/e/${slug}/checkin`} className="cta-underline">
                at the door? check in →
              </Link>
            )}
          </div>
        </div>
      )}

      {state.revealed && (
        <Link
          href={`/e/${slug}/reveal`}
          className="border-2 border-vermilion px-4 py-4 text-center font-bold text-vermilion transition-colors hover:bg-vermilion hover:text-paper"
        >
          the night has developed → see the reveal
        </Link>
      )}

      {/* lineup, typeset like a gig bill */}
      <section>
        <h2 className="mb-2 font-mono text-xs tracking-widest text-smoke">
          the lineup
        </h2>
        {state.lineup.length === 0 ? (
          <p className="font-quote italic text-smoke">
            nobody yet. be the legend who goes first.
          </p>
        ) : (
          <p className="text-xl font-bold leading-relaxed">
            {state.lineup.map((g, i) => (
              <span key={g.guestNumber}>
                {i > 0 && <span className="text-smoke"> · </span>}
                <span className={g.status === "manifesting" ? "text-smoke" : ""}>
                  {g.name}
                </span>
              </span>
            ))}
          </p>
        )}
      </section>

      {/* group chat — agent + host + guests */}
      <section className="border-t-2 border-ink pt-6">
        <h2 className="mb-3 font-mono text-xs tracking-widest text-smoke">
          the group chat
        </h2>
        <div className="flex max-h-80 flex-col gap-2 overflow-y-auto">
          <AnimatePresence initial={false}>
            {state.messages.map((m) => (
              <motion.div
                key={m.id}
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={spring}
                className="text-sm"
              >
                <span
                  className={`font-mono text-xs ${m.isAgent ? "text-vermilion" : "text-smoke"}`}
                >
                  {m.from}:
                </span>{" "}
                {m.body}
                {m.kind === "reminder" && isJoined && (
                  <button
                    onClick={async () => {
                      await stillInAction(slug);
                      await refresh();
                    }}
                    className="ml-2 border border-ink px-2 py-0.5 font-mono text-xs hover:bg-ink hover:text-paper"
                  >
                    yes ✓
                  </button>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
          <div ref={chatEnd} />
        </div>
        {isJoined ? (
          <form onSubmit={sendChat} className="mt-3 flex gap-2">
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="say something"
              className="min-w-0 flex-1 border-2 border-ink bg-paper px-3 py-2 text-sm outline-none focus:border-vermilion"
            />
            <button className="border-2 border-ink px-4 py-2 font-mono text-sm hover:bg-ink hover:text-paper">
              send
            </button>
          </form>
        ) : (
          <p className="mt-3 font-mono text-xs text-smoke">rsvp to join the chat.</p>
        )}
      </section>

      {/* host controls */}
      {state.isHost && (
        <section className="border-t-2 border-hairline pt-4">
          <h2 className="mb-2 font-mono text-xs tracking-widest text-smoke">
            host tools
          </h2>
          <div className="flex flex-wrap gap-4 font-mono text-sm">
            <Link href={`/e/${slug}/door`} className="cta-underline">
              door qr →
            </Link>
            {!state.revealed && new Date(state.startsAt) < new Date() && (
              <button
                onClick={async () => {
                  await revealNowAction(slug);
                  await refresh();
                }}
                className="cta-underline"
              >
                develop the shots now
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
