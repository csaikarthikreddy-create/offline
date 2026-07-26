"use client";

import Link from "next/link";
import { daypart } from "@/lib/daypart";
import { formatInZone, DEFAULT_TZ } from "@/lib/timezone";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion, AnimatePresence } from "motion/react";
import IdentityGate from "./IdentityGate";
import OneShotCTA from "./OneShotCTA";
import Poster from "./Poster";
import { personalInk } from "@/lib/design-spec";
import CrowdChip from "./CrowdChip";
import CrowdContactSheet from "./CrowdContactSheet";
import SectionLabel from "./SectionLabel";
import Logo from "./Logo";
import { CROWD_SHEET_MIN, CROWD_SHEET_COLS } from "@/lib/crowd-sheet";
import {
  DOORS_OPEN_BEFORE_MS,
  DOORS_CLOSE_AFTER_MS,
  RSVP_CLOSE_AFTER_MS,
} from "@/lib/event-window";
import {
  rsvpAction,
  chatSendAction,
  stillInAction,
  revealNowAction,
  reactAction,
} from "@/app/actions";
import { SPRING } from "@/lib/motion";
import ErrorStamp from "./ErrorStamp";
import StampDie from "./StampDie";

/** Everything live on the event page. Two very different views:
 *  - guest: rsvp → ticket (address prints on a yes) → check-in → one shot
 *  - host: the door (code + qr as one unit) + develop — invite share
 *    lives on the poster above. host is the house, never a guest spot. */

interface LiveState {
  title: string;
  startsAt: string;
  timezone?: string | null;
  capacity: number;
  stylePack: string;
  vibe: string;
  finePrint: string;
  byob: boolean;
  spotsTaken: number;
  checkedInCount: number;
  shotCount: number;
  revealed: boolean;
  canceled: boolean;
  isHost: boolean;
  hostTookShot: boolean;
  chatHidden: boolean;
  doorCode: string | null;
  address: string | null;
  lineupHidden: boolean;
    me: {
    status: string;
    guestNumber: number;
    checkedIn: boolean;
    knocking?: boolean; // deprecated ✶ always false after instant check-in
    tookShot: boolean;
  } | null;
  lineup: {
    name: string;
    userId: string;
    hasAvatar: boolean;
    avatarV?: string;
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
    reactions?: Record<string, number>;
    myReactions?: string[];
  }[];
}

type Status = "in" | "manifesting" | "not_perceived";

const spring = SPRING;
const pad = (n: number) => String(n).padStart(3, "0");
// the room's fixed reaction set — client-safe mirror of services' REACTIONS
const REACTIONS = ["❤️", "😂", "🔥", "🙌", "👀"] as const;

/* tap-reactions under a message — existing ones show as counts, a ＋ opens
   the picker. no photos in the chat; this is the color. */
function MessageReactions({
  msg,
  canReact,
  onReact,
}: {
  msg: LiveState["messages"][number];
  canReact: boolean;
  onReact: (emoji: string) => void;
}) {
  const [picking, setPicking] = useState(false);
  const counts = msg.reactions ?? {};
  const mine = msg.myReactions ?? [];
  const shown = REACTIONS.filter((e) => counts[e]);

  return (
    <div className="mt-1 flex flex-wrap items-center gap-1">
      {shown.map((e) => {
        const on = mine.includes(e);
        return (
          <button
            key={e}
            type="button"
            disabled={!canReact}
            onClick={() => onReact(e)}
            className={`flex items-center gap-0.5 rounded-full border px-1.5 py-px text-xs leading-none transition-colors ${
              on
                ? "border-pink bg-pink/15 text-ink"
                : "border-ink/20 bg-paper/60 text-smoke hover:border-ink"
            } ${canReact ? "" : "cursor-default"}`}
          >
            <span>{e}</span>
            <span className="tnum font-mono text-[10px]">{counts[e]}</span>
          </button>
        );
      })}
      {canReact && (
        <div className="relative">
          {/* a quiet react affordance — revealed on hover (desktop), kept
              faint on touch; never a boxed ＋ shouting on every line */}
          <button
            type="button"
            onClick={() => setPicking((p) => !p)}
            aria-label="react"
            className={`text-[11px] leading-none text-smoke/60 transition-opacity hover:text-pink focus-visible:opacity-100 max-sm:opacity-60 sm:opacity-0 sm:group-hover/msg:opacity-100 ${
              picking ? "opacity-100 text-pink sm:opacity-100" : ""
            }`}
          >
            react
          </button>
          {picking && (
            <>
              <div
                className="fixed inset-0 z-20"
                aria-hidden
                onClick={() => setPicking(false)}
              />
              <div className="absolute bottom-full left-0 z-30 mb-1 flex gap-1 border-2 border-ink bg-paper px-1.5 py-1 shadow-[3px_3px_0_var(--color-ink)]">
                {REACTIONS.map((e) => (
                  <button
                    key={e}
                    type="button"
                    onClick={() => {
                      onReact(e);
                      setPicking(false);
                    }}
                    className="text-lg leading-none transition-transform hover:scale-125"
                  >
                    {e}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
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

/* passport stamp — the same seeded die that lands in your passport,
   pressed onto the ticket. one stamp language everywhere. */
function PassportStamp({
  id,
  glyph,
  label,
  sub,
  rotate,
  faded = false,
}: {
  id: string;
  glyph?: string;
  label: string;
  sub?: string;
  rotate: number;
  faded?: boolean;
}) {
  return (
    <div aria-hidden className="pointer-events-none select-none">
      <StampDie
        id={id}
        glyph={glyph}
        label={label}
        sub={sub}
        size={60}
        rotate={rotate}
        faded={faded}
      />
    </div>
  );
}

/* the ticket — straight, useful: full title, when, where. № is a detail. */
function Ticket({
  title,
  startsAt,
  timezone,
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
  timezone?: string | null;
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
  // format in the VENUE's zone (fallback default), not the viewer's — so a
  // guest in another city still sees the host's stated clock time
  const tz = timezone ?? DEFAULT_TZ;
  const date = formatInZone(d, tz, {
    weekday: "long",
    month: "short",
    day: "numeric",
  }).toLowerCase();
  const time = formatInZone(d, tz, { hour: "numeric", minute: "2-digit" })
    .toLowerCase()
    .replace(" ", "");
  const stampDate = formatInZone(d, tz, {
    month: "short",
    day: "numeric",
  }).toLowerCase();

  return (
    <motion.div
      initial={reduced ? false : { scale: 1.2, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={spring}
      className="relative w-full"
    >
      <div className="flex overflow-hidden border-2 border-ink bg-paper shadow-[5px_5px_0_var(--color-ink)]">
        <div className="relative min-w-0 flex-1 px-3 py-2.5">
          <div className="relative z-10">
            <Logo size="ticket" />
            <p className="mt-1 break-words text-xl font-extrabold leading-tight tracking-tight">
              {title}
            </p>
            <p className="tnum mt-1 font-mono text-[11px] tracking-wide">
              {date} · {time}
            </p>
            {status === "in" ? (
              <p className="mt-0.5 font-mono text-[11px] tracking-wide text-flash">
                {address ?? "…"}
              </p>
            ) : (
              <p className="mt-0.5 font-mono text-[11px] tracking-wide text-smoke">
                address unlocks on a yes
              </p>
            )}
            {status === "in" && !checkedIn && (
              <p className="mt-2 w-fit border border-ink bg-butter px-2 py-0.5 font-mono text-[10px] tracking-widest">
                admit one
              </p>
            )}
          </div>

          {checkedIn && (
            <div className="pointer-events-none absolute right-3 top-1/2 z-20 flex -translate-y-1/2 items-center">
              {tookShot && (
                <motion.div
                  initial={reduced ? false : { scale: 2.2, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ ...spring, delay: 0.25 }}
                  className="relative z-10"
                >
                  <PassportStamp
                    id={`shot-${title}`}
                    glyph="◉"
                    label="shot"
                    sub="in the can"
                    rotate={11}
                    faded
                  />
                </motion.div>
              )}
              <motion.div
                initial={reduced ? false : { scale: 2.2, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ ...spring, delay: 0.1 }}
                className={tookShot ? "-ml-7" : ""}
              >
                <PassportStamp
                  id={`entry-${title}`}
                  glyph="✶"
                  label="entry"
                  sub={stampDate}
                  rotate={-14}
                  faded
                />
              </motion.div>
            </div>
          )}
        </div>
        <div className="my-1.5 border-l-2 border-dashed border-ink" aria-hidden />
        <div className="flex w-[4.5rem] shrink-0 flex-col items-center justify-center gap-1 bg-butter px-2 py-2">
          <span className="tnum font-mono text-[10px] text-smoke">
            № {pad(guestNumber)}
            <span className="opacity-60">/{capacity}</span>
          </span>
          <div aria-hidden className="w-14 border border-ink">
            {poster}
          </div>
          {!checkedIn && <Barcode seed={guestNumber} />}
        </div>
      </div>
    </motion.div>
  );
}

/* the crowd — real polaroids with names, not a wall of tiny faces.
   preview a clean grid, rest in a modal. */
const CROWD_PREVIEW = 6;

const crowdLabel = (started: boolean) =>
  started ? "who was there" : "who's coming";

type LineupGuest = LiveState["lineup"][number];

function lineupGuests(lineup: LineupGuest[]) {
  return lineup.map((g) => ({
    userId: g.userId,
    name: g.name,
    guestNumber: g.guestNumber,
    hasAvatar: g.hasAvatar,
    avatarV: g.avatarV,
    soft: g.status === "manifesting",
    checkedIn: g.checkedIn,
  }));
}

function CrowdModal({
  lineup,
  started,
  linkable,
  onClose,
}: {
  lineup: LineupGuest[];
  started: boolean;
  linkable: boolean;
  onClose: () => void;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/40 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal
      aria-label={crowdLabel(started)}
    >
      <div
        className="flex max-h-[min(85dvh,720px)] w-full max-w-xl flex-col border-2 border-ink bg-paper shadow-[6px_6px_0_var(--color-butter)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-baseline justify-between gap-3 border-b-2 border-ink px-4 py-3">
          <h3
            className="text-xl font-extrabold lowercase tracking-tight"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {crowdLabel(started)}
            <span className="tnum ml-2 text-flash">{pad(lineup.length)}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="font-mono text-xs text-smoke transition-colors hover:text-ink"
          >
            close ✕
          </button>
        </div>
        <div className="overflow-y-auto px-4 py-4">
          {lineup.length > CROWD_SHEET_MIN ? (
            <CrowdContactSheet
              guests={lineupGuests(lineup)}
              profileHref={linkable ? (name) => `/u/${name}` : undefined}
            />
          ) : (
          <div className="grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-4">
            {lineup.map((g) => (
              <CrowdChip
                key={g.userId}
                userId={g.userId}
                name={g.name}
                guestNumber={g.guestNumber}
                hasAvatar={g.hasAvatar}
                avatarV={g.avatarV}
                soft={g.status === "manifesting"}
                checkedIn={g.checkedIn}
                profileHref={linkable ? `/u/${g.name}` : undefined}
              />
            ))}
          </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

function CrowdWall({
  lineup,
  hidden,
  started,
  linkable,
}: {
  lineup: LineupGuest[];
  hidden: boolean;
  started: boolean;
  linkable: boolean;
}) {
  const [showAll, setShowAll] = useState(false);
  const label = crowdLabel(started);

  if (hidden)
    return (
      <p className="font-quote italic text-smoke">
        the guest list is for guests. sign in to see {label}.
      </p>
    );
  if (lineup.length === 0)
    return (
      <p className="font-quote italic text-smoke">
        {started ? "crickets. nobody on the list." : "nobody yet. be first."}
      </p>
    );

  const sheet = lineup.length > CROWD_SHEET_MIN;
  const shown = sheet ? lineup : lineup.slice(0, CROWD_PREVIEW);
  const hasMore = lineup.length > CROWD_PREVIEW;

  return (
    <>
      {sheet ? (
        <CrowdContactSheet
          guests={lineupGuests(lineup)}
          profileHref={linkable ? (name) => `/u/${name}` : undefined}
          limit={CROWD_SHEET_COLS}
        />
      ) : (
      <div className="grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-4">
        {shown.map((g) => (
          <CrowdChip
            key={g.userId}
            userId={g.userId}
            name={g.name}
            guestNumber={g.guestNumber}
            hasAvatar={g.hasAvatar}
            avatarV={g.avatarV}
            soft={g.status === "manifesting"}
            checkedIn={g.checkedIn}
            profileHref={linkable ? `/u/${g.name}` : undefined}
          />
        ))}
      </div>
      )}
      {hasMore && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="mt-4 w-full border-2 border-ink px-4 py-2.5 font-mono text-xs tracking-wide transition-colors hover:border-pink hover:text-pink"
        >
          view all {lineup.length} →
        </button>
      )}
      {showAll && (
        <CrowdModal
          lineup={lineup}
          started={started}
          linkable={linkable}
          onClose={() => setShowAll(false)}
        />
      )}
    </>
  );
}

/* host view: invite lives on the poster above; here is only the door +
 *  day-of ops. code + qr are one thing — how people get in. */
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
      <SectionLabel>you&apos;re the host</SectionLabel>
      <div className="relative mt-1 w-fit">
        <span
          aria-hidden
          className="crayon absolute inset-0 select-none text-4xl font-extrabold lowercase leading-none tracking-tight"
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
          className="group flex min-w-0 flex-1 flex-col border-2 border-ink bg-paper transition-colors hover:border-pink"
        >
          <div className="flex flex-1 flex-col justify-center px-3.5 py-2.5">
            <span className="font-mono text-[10px] tracking-[0.3em] text-smoke">
              door code
            </span>
            <span className="mt-1 break-all font-mono text-2xl font-bold leading-none tracking-widest text-flash">
              {state.doorCode}
            </span>
            <span className="mt-2 font-mono text-[10px] tracking-widest text-smoke">
              no camera? type this ↑
            </span>
          </div>
          <div className="flex items-center justify-between border-t-2 border-ink bg-ink px-3.5 py-2 font-mono text-xs text-paper transition-colors group-hover:bg-pink">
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
          <span className="mt-1 text-center font-mono text-[10px] leading-tight tracking-widest text-smoke">
            through
            <br />
            the door
          </span>
        </div>
      </div>

      {/* the numbers — a strip, not a dashboard */}
      <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1.5 font-mono text-[10px] tracking-widest text-smoke">
        <span className="bg-butter px-1.5 py-0.5 text-ink">
          {state.spotsTaken} yes
        </span>
        <span className="bg-powder px-1.5 py-0.5 text-ink">
          {state.lineup.filter((g) => g.status === "manifesting").length} maybe
        </span>
        {state.lineup.filter((g) => g.status === "waitlist").length > 0 && (
          <span className="bg-powder px-1.5 py-0.5 text-ink">
            {state.lineup.filter((g) => g.status === "waitlist").length} on the bench
          </span>
        )}
        <span className="bg-butter px-1.5 py-0.5 text-ink">
          {state.shotCount} shots
        </span>
        {started && state.spotsTaken > 0 && (
          <span>
            ✶ {Math.round((state.checkedInCount / state.spotsTaken) * 100)}% of
            yeses walked in
          </span>
        )}
      </p>

      {/* the host is at the party too — one shot, same rules as the room */}
      {started && !state.revealed && !state.canceled && (
        state.hostTookShot ? (
          <p className="mt-4 w-fit border-2 border-leaf px-3 py-1.5 font-mono text-xs tracking-widest text-leaf">
            ✶ your shot is in the can
          </p>
        ) : (
          <Link
            href={`/e/${slug}/shot`}
            className="mt-4 block border-4 border-ink bg-pink px-4 py-3 text-center font-bold text-night shadow-[5px_5px_0_var(--color-ink)] transition-colors hover:bg-butter sm:w-fit"
          >
            you&apos;re in the room too ✶ take your one shot →
          </Link>
        )
      )}

      {!state.revealed && started && (
        /* phones: a full-width bar under the stats; laptop: tucked right */
        <div className="mt-3 sm:flex sm:justify-end">
          <button
            onClick={onReveal}
            className="w-full border-2 border-flash px-4 py-2 font-mono text-sm text-flash transition-colors hover:bg-pink hover:text-paper sm:w-auto"
          >
            develop the shots now →
          </button>
        </div>
      )}
    </section>
  );
}

export default function EventLive({
  slug,
  joined,
  inviteKey,
}: {
  slug: string;
  joined: boolean;
  /** private events: proves this viewer arrived through the invite link */
  inviteKey?: string | null;
}) {
  const [state, setState] = useState<LiveState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isJoined, setIsJoined] = useState(joined);
  const [pendingStatus, setPendingStatus] = useState<Status | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [revealGate, setRevealGate] = useState(false);
  const reduced = useReducedMotion();
  const chatEnd = useRef<HTMLDivElement>(null);
  const chatScroll = useRef<HTMLDivElement>(null);
  const msgCount = useRef(0);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/events/${slug}/state${inviteKey ? `?k=${inviteKey}` : ""}`,
        { cache: "no-store" },
      );
      if (!res.ok) {
        setLoadError("couldn't load the lineup ✶ try refreshing");
        return;
      }
      setState(await res.json());
      setLoadError(null);
    } catch {
      setLoadError("couldn't load the lineup ✶ try refreshing");
    }
  }, [slug, inviteKey]);

  // live polling that respects the phone: hidden tabs don't poll at all
  // (they catch up the moment you come back), and once the night is over
  // or developed the 4s heartbeat relaxes to 30s.
  const liveNight =
    !state ||
    (!state.revealed &&
      Date.now() < +new Date(state.startsAt) + DOORS_CLOSE_AFTER_MS);
  useEffect(() => {
    refresh();
    const id = setInterval(() => {
      if (document.visibilityState === "hidden") return;
      refresh();
    }, liveNight ? 4000 : 30000);
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh, liveNight]);

  // the chat window is a fixed pane — new messages scroll inside it,
  // they never stretch the page. keep the latest line in view.
  const messageCount = state?.messages.length ?? 0;
  useEffect(() => {
    const el = chatScroll.current;
    if (!el || messageCount === msgCount.current) return;
    msgCount.current = messageCount;
    el.scrollTop = el.scrollHeight;
  }, [messageCount]);

  const doRsvp = async (status: Status) => {
    if (!isJoined) {
      setPendingStatus(status);
      return;
    }
    setError(null);
    const res = await rsvpAction(slug, status, inviteKey);
    if (!res.ok) setError(res.error);
    await refresh();
  };

  const sendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = chatInput.trim();
    if (!body) return;
    setChatInput("");
    await chatSendAction(slug, body, inviteKey);
    await refresh();
    chatEnd.current?.scrollIntoView({ behavior: "smooth" });
  };

  const react = async (messageId: string, emoji: string) => {
    // optimistic: flip it locally, then confirm on the next poll
    setState((s) => {
      if (!s) return s;
      return {
        ...s,
        messages: s.messages.map((m) => {
          if (m.id !== messageId) return m;
          const mine = m.myReactions ?? [];
          const counts = { ...(m.reactions ?? {}) };
          const on = mine.includes(emoji);
          counts[emoji] = Math.max(0, (counts[emoji] ?? 0) + (on ? -1 : 1));
          if (counts[emoji] === 0) delete counts[emoji];
          return {
            ...m,
            reactions: counts,
            myReactions: on
              ? mine.filter((e) => e !== emoji)
              : [...mine, emoji],
          };
        }),
      };
    });
    await reactAction(slug, messageId, emoji);
    await refresh();
  };

  if (!state)
    return loadError ? (
      <div className="py-8">
        <ErrorStamp>{loadError}</ErrorStamp>
      </div>
    ) : (
      /* never a blank beat — the page sketches itself while the state loads:
         a ticket-shaped card, a stat strip, a chat pane */
      <div aria-hidden className="flex flex-1 flex-col gap-8 py-1">
        <div className="skeleton h-28 w-full border-2 border-ink/20" />
        <div className="flex gap-2">
          <div className="skeleton h-7 w-20 border border-ink/10" />
          <div className="skeleton h-7 w-24 border border-ink/10" />
          <div className="skeleton h-7 w-16 border border-ink/10" />
        </div>
        <div className="flex flex-wrap gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton h-16 w-16 rounded-full" />
          ))}
        </div>
        <div className="skeleton h-48 w-full border-2 border-ink/20" />
        <p className="sr-only" role="status">
          loading the lineup…
        </p>
      </div>
    );

  const me = state.me;
  const declined = me?.status === "not_perceived";
  const started = new Date(state.startsAt) < new Date();
  // two clocks: remote rsvps freeze 15 min in; the door (check-in + one
  // shot) stays open 6h for the actually-present
  const over = Date.now() > +new Date(state.startsAt) + DOORS_CLOSE_AFTER_MS;
  const rsvpClosed =
    Date.now() > +new Date(state.startsAt) + RSVP_CLOSE_AFTER_MS;

  return (
    <div className="flex flex-1 flex-col gap-5 lg:gap-7">
      {state.canceled && (
        <p className="border-4 border-ink bg-butter px-4 py-4 text-center font-bold">
          this {daypart(state.startsAt)} was called off. rain check ✶
        </p>
      )}

      {/* ---------------- host view ---------------- */}
      {state.isHost && (
        <>
          <HostConsole
            slug={slug}
            state={state}
            onReveal={async () => {
              const res = await revealNowAction(slug);
              if (!res.ok) setError(res.error);
              await refresh();
            }}
          />
          <ErrorStamp>{error}</ErrorStamp>
        </>
      )}

      {/* ---------------- guest view ---------------- */}
      {!state.isHost &&
        !state.canceled &&
        (!me || declined ? (
          over ? (
            /* it happened without you — the list is history now */
            <p className="font-quote italic text-smoke">
              this {daypart(state.startsAt)} already happened. catch the next one ✶
            </p>
          ) : rsvpClosed ? (
            /* rsvps froze 15 min in — but the door itself still works */
            <div className="flex flex-col gap-2">
              <p className="font-quote italic text-smoke">
                the list closed when the {daypart(state.startsAt)} started.
              </p>
              <Link
                href={`/e/${slug}/checkin`}
                className="cta-underline w-fit font-mono text-sm"
              >
                actually there? check in at the door →
              </Link>
            </div>
          ) : (
          /* rsvp — three honest options, framed so it reads as THE action */
          <div className="flex flex-col gap-3">
            <SectionLabel className="mb-0">
              {declined ? "changed your mind?" : "will you be there?"}
            </SectionLabel>
            <div className="flex items-stretch gap-2">
              <button
                onClick={() => doRsvp("in")}
                className="flex-1 border-2 border-ink bg-ink px-6 py-3 text-base font-bold text-paper transition-colors hover:border-pink hover:bg-pink"
              >
                {state.spotsTaken >= state.capacity ? "join the waitlist" : "yes ✶"}
              </button>
              <button
                onClick={() => doRsvp("manifesting")}
                title="a soft yes"
                className="border-2 border-ink bg-butter px-5 py-3 text-base font-semibold transition-colors hover:bg-paper"
              >
                maybe
              </button>
              <button
                onClick={() => doRsvp("not_perceived")}
                title="no hard feelings"
                className="border-2 border-ink/40 px-5 py-3 text-base text-smoke transition-colors hover:border-ink"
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
                    const res = await rsvpAction(slug, s, inviteKey);
                    if (!res.ok) setError(res.error);
                    await refresh();
                  }}
                />
              </div>
            )}
            <ErrorStamp>{error}</ErrorStamp>
          </div>
          )
        ) : (
          /* you hold a ticket */
          <div className="flex flex-col gap-5">
            <Ticket
              title={state.title}
              startsAt={state.startsAt}
              timezone={state.timezone}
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

            {me.status === "in" && !over && !state.revealed && (
              <a
                href={`/api/events/${slug}/calendar${inviteKey ? `?k=${inviteKey}` : ""}`}
                className="w-fit border-2 border-ink bg-paper px-3 py-1.5 font-mono text-[11px] tracking-widest text-ink transition-colors hover:bg-butter"
              >
                ✶ add to calendar ↓
              </a>
            )}

            {me.checkedIn ? (
              !me.tookShot &&
              !state.revealed &&
              !over &&
              (Date.now() >= +new Date(state.startsAt) ? (
                <OneShotCTA slug={slug} />
              ) : (
                <p className="w-fit border-2 border-dashed border-ink/40 bg-paper/60 px-3 py-1.5 font-mono text-xs tracking-widest text-smoke">
                  you&apos;re in ✶ your one shot unlocks when the {daypart(state.startsAt)} starts
                </p>
              ))
            ) : over ? (
              /* missed it — the ticket stays, the buttons don't */
              <p className="font-quote italic text-smoke">
                this {daypart(state.startsAt)} already happened ✶ the door is closed.
              </p>
            ) : (
              <>
                {me.status === "waitlist" && (
                  <p className="w-fit border-2 border-ink bg-powder px-3 py-1.5 font-mono text-xs tracking-widest">
                    you&apos;re on the bench ✶ first opening is yours. we&apos;ll text you
                  </p>
                )}
                <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2 font-mono text-sm">
                  {/* status changes freeze with the list; the door outlives it */}
                  {!rsvpClosed && me.status !== "in" && (
                    <button onClick={() => doRsvp("in")} className="cta-underline">
                      make it a yes
                    </button>
                  )}
                  {Date.now() >=
                    +new Date(state.startsAt) - DOORS_OPEN_BEFORE_MS && (
                    <Link href={`/e/${slug}/checkin`} className="cta-underline">
                      at the door? check in →
                    </Link>
                  )}
                  {!rsvpClosed && me.status === "in" && (
                    <button
                      onClick={() => doRsvp("manifesting")}
                      className="text-smoke transition-colors hover:text-ink"
                    >
                      actually, maybe
                    </button>
                  )}
                  {!rsvpClosed && (
                    <button
                      onClick={() => doRsvp("not_perceived")}
                      className="text-smoke transition-colors hover:text-ink"
                    >
                      actually, no
                    </button>
                  )}
                </div>
              </>
            )}
            <ErrorStamp>{error}</ErrorStamp>
          </div>
        ))}

      {state.revealed &&
        (isJoined ? (
          <Link
            href={`/e/${slug}/reveal`}
            className="border-2 border-flash px-4 py-4 text-center font-bold text-flash transition-colors hover:bg-pink hover:text-paper"
          >
            the {daypart(state.startsAt)} has developed → see the reveal
          </Link>
        ) : (
          /* signed out: the reveal exists, but it takes a name to knock */
          <div className="border-2 border-ink p-4">
            {revealGate ? (
              <>
                <p className="mb-3 font-mono text-xs tracking-widest text-smoke">
                  the reveal is for people, not passersby ✶ who are you?
                </p>
                <IdentityGate
                  cta="that's me — show me the room"
                  onIdentified={async () => {
                    setIsJoined(true);
                    await refresh();
                  }}
                />
              </>
            ) : (
              <button
                onClick={() => setRevealGate(true)}
                className="w-full py-1 text-center font-bold text-flash"
              >
                the {daypart(state.startsAt)} has developed ✶ sign in to see the reveal
              </button>
            )}
          </div>
        ))}

      {/* the crowd — faces, not a list of names. once the night has
          developed, the reveal album owns "who was there", so this drops */}
      {!state.revealed && (
        <section>
          <SectionLabel
            note={
              !state.lineupHidden && state.lineup.length > 0 ? (
                <span className="tnum text-flash">
                  {pad(state.lineup.length)}
                </span>
              ) : undefined
            }
          >
            {crowdLabel(started)}
          </SectionLabel>
          <CrowdWall
            lineup={state.lineup}
            hidden={state.lineupHidden}
            started={started}
            linkable={!state.lineupHidden}
          />
        </section>
      )}

      {/* group chat — agent + host + guests. fixed pane on phones; on
          laptop it flexes (basis-0, so content never sets the height) to
          bottom-align with the poster column and soak up the whitespace */}
      <section className="flex flex-col border-t-2 border-ink pt-6 lg:min-h-0 lg:flex-1">
        <SectionLabel
          className="mb-3"
          note={
            started && state.checkedInCount > 0 ? (
              <span className="flex items-center gap-1 text-leaf">
                <span
                  aria-hidden
                  className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-leaf"
                />
                {state.checkedInCount} in the room
              </span>
            ) : undefined
          }
        >
          the group chat
        </SectionLabel>
        {state.lineupHidden ? (
          /* signed out: the room is talking, but you can't hear it yet */
          <p className="font-quote italic text-smoke">
            the group chat is for guests. sign in to read it.
          </p>
        ) : state.chatHidden ? (
          /* signed in but not on the list — the room isn't yours yet */
          <p className="font-quote italic text-smoke">
            the group chat opens when you&apos;re on the list ✶ rsvp up top.
          </p>
        ) : (
        <div
          ref={chatScroll}
          className={`flex flex-col gap-2 overflow-y-auto lg:h-auto lg:flex-1 lg:basis-0 ${
            state.messages.length === 0
              ? "" /* empty room: no fixed void — the input sits right here */
              : "max-h-64 lg:min-h-56"
          }`}
        >
          {state.messages.length === 0 && (
            <p className="font-quote text-sm italic text-smoke">
              nobody&apos;s said anything yet ✶ you first.
            </p>
          )}
          <AnimatePresence initial={false}>
            {state.messages.map((m) => (
              <motion.div
                key={m.id}
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={spring}
                className="group/msg text-sm"
              >
                <div>
                  <span
                    className={`font-mono text-xs font-semibold ${m.isAgent ? "text-flash" : ""}`}
                    style={m.isAgent ? undefined : { color: personalInk(m.from) }}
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
                      className="ml-2 border border-ink bg-butter px-2 py-0.5 font-mono text-xs hover:bg-ink hover:text-paper"
                    >
                      yes ✓
                    </button>
                  )}
                </div>
                <MessageReactions
                  msg={m}
                  canReact={!!(state.isHost || state.me)}
                  onReact={(emoji) => react(m.id, emoji)}
                />
              </motion.div>
            ))}
          </AnimatePresence>
          <div ref={chatEnd} />
        </div>
        )}
        {/* speaking is for the list — host or anyone holding a ticket */}
        {state.isHost || state.me ? (
          <form onSubmit={sendChat} className="mt-3 flex gap-2">
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="say something"
              className="min-w-0 flex-1 border-2 border-ink bg-paper px-3 py-2 text-sm outline-none focus:border-pink"
            />
            <button className="border-2 border-ink px-4 py-2 font-mono text-sm hover:bg-ink hover:text-paper">
              send
            </button>
          </form>
        ) : (
          !state.lineupHidden && (
            <p className="mt-3 font-mono text-xs text-smoke">
              rsvp to join the chat.
            </p>
          )
        )}
      </section>
    </div>
  );
}
