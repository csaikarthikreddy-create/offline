"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, AnimatePresence } from "motion/react";
import Link from "next/link";
import IdentityGate from "./IdentityGate";
import Poster from "./Poster";
import CrowdChip from "./CrowdChip";
import SectionLabel from "./SectionLabel";
import Logo from "./Logo";
import {
  rsvpAction,
  chatSendAction,
  stillInAction,
  revealNowAction,
} from "@/app/actions";

/** Everything live on the event page. Two very different views:
 *  - guest: rsvp → ticket (address prints on a yes) → check-in → one shot
 *  - host: the door (code + qr as one unit) + develop — invite share
 *    lives on the poster above. host is the house, never a guest spot. */

interface LiveState {
  title: string;
  startsAt: string;
  capacity: number;
  stylePack: string;
  vibe: string;
  finePrint: string;
  byob: boolean;
  spotsTaken: number;
  checkedInCount: number;
  shotCount: number;
  revealed: boolean;
  isHost: boolean;
  doorCode: string | null;
  address: string | null;
  lineupHidden: boolean;
    me: {
    status: string;
    guestNumber: number;
    checkedIn: boolean;
    knocking?: boolean;
    tookShot: boolean;
  } | null;
  lineup: {
    name: string;
    userId: string;
    hasAvatar: boolean;
    guestNumber: number;
    status: string;
    checkedIn: boolean;
  }[];
  messages: {
    id: string;
    from: string;
    isAgent: boolean;
    kind: string;
    body: string;
  }[];
}

type Status = "in" | "manifesting" | "not_perceived";

const spring = { type: "spring" as const, stiffness: 300, damping: 20 };
const pad = (n: number) => String(n).padStart(3, "0");
/* deterministic fake barcode — seeded by guest number, stable across renders */
function Barcode({ seed }: { seed: number }) {
  const bars = Array.from({ length: 12 }, (_, i) => ((seed * 31 + i * 17) % 3) + 1);
  return (
    <div aria-hidden className="flex h-4 items-stretch gap-[2px]">
      {bars.map((w, i) => (
        <div key={i} style={{ width: w * 1.5 }} className="bg-ink" />
      ))}
    </div>
  );
}

/* passport stamp — ink on the ticket, not floating outside it */
function PassportStamp({
  kind,
  label,
  sub,
  rotate,
}: {
  kind: "entry" | "shot";
  label: string;
  sub?: string;
  rotate: number;
}) {
  const ink = kind === "entry" ? "var(--color-vermilion)" : "var(--color-ink)";
  return (
    <div
      aria-hidden
      className="pointer-events-none select-none"
      style={{ transform: `rotate(${rotate}deg)` }}
    >
      <div
        className="flex flex-col items-center justify-center rounded-full border-[3px] border-dashed px-3 py-2 text-center"
        style={{
          borderColor: ink,
          color: ink,
          background: "rgba(250,250,250,0.72)",
          minWidth: 76,
          minHeight: 76,
        }}
      >
        <span className="font-mono text-[8px] font-bold tracking-[0.35em]">
          ✶ offline
        </span>
        <span
          className="mt-0.5 text-sm font-extrabold uppercase leading-none tracking-tight"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {label}
        </span>
        {sub && (
          <span className="mt-1 font-mono text-[7px] tracking-widest opacity-80">
            {sub}
          </span>
        )}
      </div>
    </div>
  );
}

/* the ticket — straight, useful: full title, when, where. № is a detail. */
function Ticket({
  title,
  startsAt,
  guestNumber,
  capacity,
  status,
  checkedIn,
  tookShot,
  address,
  poster,
}: {
  title: string;
  startsAt: string;
  guestNumber: number;
  capacity: number;
  status: string;
  checkedIn: boolean;
  tookShot: boolean;
  address: string | null;
  poster: React.ReactNode;
}) {
  const reduced = useReducedMotion();
  const d = new Date(startsAt);
  const date = d
    .toLocaleDateString("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
    })
    .toLowerCase();
  const time = d
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    .toLowerCase()
    .replace(" ", "");
  const stampDate = d
    .toLocaleDateString("en-US", { month: "short", day: "numeric" })
    .toLowerCase();

  return (
    <motion.div
      initial={reduced ? false : { scale: 1.2, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={spring}
      className="relative w-full"
    >
      <div className="flex overflow-hidden border-2 border-ink bg-paper shadow-[5px_5px_0_var(--color-ink)]">
        <div className="relative min-w-0 flex-1 p-4">
          <Logo />
          <p className="mt-2 break-words text-2xl font-extrabold leading-tight tracking-tight">
            {title}
          </p>
          <p className="tnum mt-2 font-mono text-xs tracking-wide">
            {date} · {time}
          </p>
          {status === "in" ? (
            <p className="mt-1 font-mono text-xs tracking-wide text-vermilion">
              {address ?? "…"}
            </p>
          ) : (
            <p className="mt-1 font-mono text-xs tracking-wide text-smoke">
              address unlocks on a yes
            </p>
          )}
          {status === "in" && !checkedIn && (
            <p className="mt-3 w-fit border border-ink px-2 py-0.5 font-mono text-[10px] tracking-[0.2em]">
              admit one
            </p>
          )}

          {checkedIn && (
            <motion.div
              initial={reduced ? false : { scale: 2.2, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ ...spring, delay: 0.1 }}
              className="absolute bottom-2 right-2"
            >
              <PassportStamp
                kind="entry"
                label="entry"
                sub={stampDate}
                rotate={-14}
              />
            </motion.div>
          )}
          {checkedIn && tookShot && (
            <motion.div
              initial={reduced ? false : { scale: 2.2, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ ...spring, delay: 0.25 }}
              className="absolute bottom-6 right-14"
            >
              <PassportStamp
                kind="shot"
                label="shot"
                sub="in the can"
                rotate={11}
              />
            </motion.div>
          )}
        </div>
        <div className="my-2 border-l-2 border-dashed border-ink" aria-hidden />
        <div className="flex w-24 shrink-0 flex-col items-center justify-center gap-1.5 p-3">
          <span className="tnum font-mono text-xs text-smoke">
            № {pad(guestNumber)}
            <span className="opacity-60">/{capacity}</span>
          </span>
          <div aria-hidden className="w-16 border border-ink">
            {poster}
          </div>
          {!checkedIn && <Barcode seed={guestNumber} />}
        </div>
      </div>
    </motion.div>
  );
}

/* the crowd — mini polaroids, not names. reads at 8 or 80. */
const CROWD_CAP = 120;

function CrowdWall({
  lineup,
  hidden,
}: {
  lineup: LiveState["lineup"];
  hidden: boolean;
}) {
  if (hidden)
    return (
      <p className="font-quote italic text-smoke">
        the guest list is for guests. sign in to see who&apos;s coming.
      </p>
    );
  if (lineup.length === 0)
    return (
      <p className="font-quote italic text-smoke">nobody yet. be first.</p>
    );
  const shown = lineup.slice(0, CROWD_CAP);
  const extra = lineup.length - shown.length;
  return (
    <div className="flex flex-wrap items-end gap-x-1 gap-y-2.5">
      {shown.map((g) => (
        <CrowdChip
          key={g.userId}
          userId={g.userId}
          name={g.name}
          guestNumber={g.guestNumber}
          hasAvatar={g.hasAvatar}
          soft={g.status === "manifesting"}
          checkedIn={g.checkedIn}
        />
      ))}
      {extra > 0 && (
        <span className="tnum mb-1 ml-0.5 font-mono text-[10px] text-smoke">
          +{extra}
        </span>
      )}
    </div>
  );
}

/* post-check-in: no dashboard, no bar graph. one thing to do, said loud —
   echo type + the logo's vermilion full stop. */
function OneShotCTA({ slug }: { slug: string }) {
  return (
    <Link
      href={`/e/${slug}/shot`}
      className="group relative block border-2 border-ink bg-paper p-5 shadow-[5px_5px_0_var(--color-flash)] transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
    >
      <span className="font-mono text-[10px] tracking-[0.3em] text-smoke">
        <span className="text-ink">✶</span> film loaded{" "}
        <span className="text-ink">✶</span> 1 exposure
      </span>
      <span className="relative mt-2 block w-fit">
        <span
          aria-hidden
          className="absolute inset-0 select-none text-4xl font-extrabold lowercase leading-none tracking-tight"
          style={{
            fontFamily: "var(--font-display)",
            color: "transparent",
            WebkitTextStroke: "1.5px var(--color-echo)",
            opacity: 0.9,
            transform: "translate(4px, 3px)",
          }}
        >
          take your one shot
        </span>
        <span
          className="relative text-4xl font-extrabold lowercase leading-none tracking-tight"
          style={{ fontFamily: "var(--font-display)" }}
        >
          take your one shot<span className="text-vermilion">.</span>
        </span>
      </span>
      <span className="mt-3 flex items-baseline justify-between gap-3">
        <span className="font-quote italic text-smoke">
          the room, then you. no retakes <span className="text-ink">✶</span> no
          filters
        </span>
        <span className="font-mono text-xl text-vermilion transition-transform group-hover:translate-x-1">
          →
        </span>
      </span>
    </Link>
  );
}

/* host view: invite lives on the poster above; here is only the door +
 *  night ops. code + qr are one thing — how people get in. */
function HostConsole({
  slug,
  state,
  onReveal,
}: {
  slug: string;
  state: LiveState;
  onReveal: () => Promise<void>;
}) {
  const started = new Date(state.startsAt) < new Date();
  return (
    <section>
      <p className="font-mono text-[10px] tracking-[0.3em] text-smoke">
        <span className="text-ink">✶</span> you&apos;re the host
      </p>
      <div className="relative mt-1 w-fit">
        <span
          aria-hidden
          className="absolute inset-0 select-none text-4xl font-extrabold lowercase leading-none tracking-tight"
          style={{
            fontFamily: "var(--font-display)",
            color: "transparent",
            WebkitTextStroke: "1.5px var(--color-echo)",
            opacity: 0.9,
            transform: "translate(4px, 3px)",
          }}
        >
          the door
        </span>
        <h2
          className="relative text-4xl font-extrabold lowercase leading-none tracking-tight"
          style={{ fontFamily: "var(--font-display)" }}
        >
          the door
        </h2>
      </div>

      {/* door code + check-in count — code reads full width, stat on the side */}
      <div className="mt-5 flex items-stretch gap-3">
        <Link
          href={`/e/${slug}/door`}
          className="group flex min-w-0 flex-1 flex-col border-2 border-ink bg-paper transition-colors hover:border-flash"
        >
          <div className="flex flex-1 flex-col justify-center px-4 py-3">
            <span className="font-mono text-[9px] tracking-[0.25em] text-smoke">
              door code
            </span>
            <span className="mt-1 break-all font-mono text-2xl font-bold leading-none tracking-[0.14em] text-flash">
              {state.doorCode}
            </span>
            <span className="mt-2 font-mono text-[9px] tracking-[0.15em] text-smoke">
              no camera? type this ↑
            </span>
          </div>
          <div className="flex items-center justify-between border-t-2 border-ink bg-ink px-4 py-2.5 font-mono text-xs text-paper transition-colors group-hover:bg-flash">
            <span>open qr screen</span>
            <span
              aria-hidden
              className="transition-transform group-hover:translate-x-0.5"
            >
              →
            </span>
          </div>
        </Link>

        <div className="stamp-ink flex w-[5.25rem] shrink-0 flex-col items-center justify-center px-2 py-2">
          <span className="tnum font-mono text-2xl font-bold leading-none">
            {state.checkedInCount}
            <span className="text-sm text-smoke">/{state.spotsTaken}</span>
          </span>
          <span className="mt-1 text-center font-mono text-[8px] leading-tight tracking-[0.14em] text-smoke">
            through
            <br />
            the door
          </span>
        </div>
      </div>

      {!state.revealed && started && (
        <div className="mt-3 flex justify-end">
          <button
            onClick={onReveal}
            className="border-2 border-vermilion px-4 py-2 font-mono text-sm text-vermilion transition-colors hover:bg-vermilion hover:text-paper"
          >
            develop the shots now
          </button>
        </div>
      )}
    </section>
  );
}

export default function EventLive({
  slug,
  joined,
}: {
  slug: string;
  joined: boolean;
}) {
  const [state, setState] = useState<LiveState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isJoined, setIsJoined] = useState(joined);
  const [pendingStatus, setPendingStatus] = useState<Status | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState("");
  const reduced = useReducedMotion();
  const chatEnd = useRef<HTMLDivElement>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(`/api/events/${slug}/state`, { cache: "no-store" });
      if (!res.ok) {
        setLoadError("couldn't load the lineup — try refreshing");
        return;
      }
      setState(await res.json());
      setLoadError(null);
    } catch {
      setLoadError("couldn't load the lineup — try refreshing");
    }
  }, [slug]);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 4000);
    return () => clearInterval(id);
  }, [refresh]);

  const doRsvp = async (status: Status) => {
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
      <div className="py-8 font-mono text-sm">
        {loadError ? (
          <p className="text-vermilion">{loadError}</p>
        ) : (
          <p className="animate-pulse text-smoke">loading the lineup…</p>
        )}
      </div>
    );

  const me = state.me;
  const declined = me?.status === "not_perceived";

  return (
    <div className="flex flex-col gap-10">
      {/* ---------------- host view ---------------- */}
      {state.isHost && (
        <HostConsole
          slug={slug}
          state={state}
          onReveal={async () => {
            await revealNowAction(slug);
            await refresh();
          }}
        />
      )}

      {/* ---------------- guest view ---------------- */}
      {!state.isHost &&
        (!me || declined ? (
          /* rsvp — three honest options */
          <div className="flex flex-col gap-3">
            {declined && (
              <p className="font-quote italic text-smoke">
                you said no. changed your mind?
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => doRsvp("in")}
                className="border-2 border-ink bg-ink px-6 py-2.5 text-sm font-bold text-paper transition-colors hover:border-vermilion hover:bg-vermilion"
              >
                yes
              </button>
              <button
                onClick={() => doRsvp("manifesting")}
                title="a soft yes"
                className="border-2 border-ink px-5 py-2.5 text-sm font-semibold transition-colors hover:text-vermilion"
              >
                maybe
              </button>
              <button
                onClick={() => doRsvp("not_perceived")}
                title="no hard feelings"
                className="border-2 border-hairline px-5 py-2.5 text-sm text-smoke transition-colors hover:border-ink"
              >
                no
              </button>
            </div>
            {pendingStatus && !isJoined && (
              <div className="border-2 border-ink p-4">
                <p className="mb-3 font-mono text-xs tracking-widest text-smoke">
                  one step: who are you?
                </p>
                <IdentityGate
                  cta={
                    pendingStatus === "in" ? "lock my spot" : "noted, that's me"
                  }
                  onIdentified={async () => {
                    setIsJoined(true);
                    const s = pendingStatus;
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
          /* you hold a ticket */
          <div className="flex flex-col gap-5">
            <Ticket
              title={state.title}
              startsAt={state.startsAt}
              guestNumber={me.guestNumber}
              capacity={state.capacity}
              status={me.status}
              checkedIn={me.checkedIn}
              tookShot={me.tookShot}
              address={state.address}
              poster={
                <Poster
                  title={state.title}
                  startsAt={new Date(state.startsAt)}
                  stylePack={state.stylePack}
                  vibe={state.vibe}
                  address={state.address ?? undefined}
                  byob={state.byob}
                  spotsLeft={Math.max(0, state.capacity - state.spotsTaken)}
                  capacity={state.capacity}
                />
              }
            />

            {me.checkedIn ? (
              !me.tookShot && !state.revealed && <OneShotCTA slug={slug} />
            ) : (
              <>
                <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2 font-mono text-sm">
                  {me.status !== "in" && (
                    <button onClick={() => doRsvp("in")} className="cta-underline">
                      make it a yes
                    </button>
                  )}
                  <Link href={`/e/${slug}/checkin`} className="cta-underline">
                    at the door? check in →
                  </Link>
                  {me.status === "in" && (
                    <button
                      onClick={() => doRsvp("manifesting")}
                      className="text-smoke transition-colors hover:text-ink"
                    >
                      actually, maybe
                    </button>
                  )}
                  <button
                    onClick={() => doRsvp("not_perceived")}
                    className="text-smoke transition-colors hover:text-ink"
                  >
                    actually, no
                  </button>
                </div>
              </>
            )}
            {error && <p className="text-sm text-vermilion">{error}</p>}
          </div>
        ))}

      {state.revealed && (
        <Link
          href={`/e/${slug}/reveal`}
          className="border-2 border-vermilion px-4 py-4 text-center font-bold text-vermilion transition-colors hover:bg-vermilion hover:text-paper"
        >
          the night has developed → see the reveal
        </Link>
      )}

      {/* the crowd — faces, not a list of names */}
      <section>
        <SectionLabel className="mb-3">
          who&apos;s coming
          {!state.lineupHidden && state.lineup.length > 0 && (
            <span className="tnum ml-2 text-flash">
              {pad(state.lineup.length)}
            </span>
          )}
        </SectionLabel>
        <CrowdWall lineup={state.lineup} hidden={state.lineupHidden} />
      </section>

      {/* group chat — agent + host + guests */}
      <section className="border-t-2 border-ink pt-6">
        <SectionLabel className="mb-3">the group chat</SectionLabel>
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
                {m.kind === "reminder" && isJoined && !state.isHost && (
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
    </div>
  );
}
