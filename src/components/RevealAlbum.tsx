"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { tapAction, consentAction, hostToastAction } from "@/app/actions";
import { CROWD_SHEET_MIN } from "@/lib/crowd-sheet";
import CrowdContactSheet from "./CrowdContactSheet";
/** 12h after start: every One Shot develops at once (staggered grain→image),
 *  then taps — network / crush / bff, double-blind, numbers shared only
 *  after the agent gets a yes from both. */

interface Shot {
  userId: string;
  name: string;
  guestNumber: number;
  shotData: string;
  shotNote?: string | null;
  /** they flipped crushes off — the 💘 doesn't render on their print */
  crushOpen?: boolean;
}
interface Match {
  id: string;
  kind: string;
  otherName: string;
  otherPhone: string | null;
  otherLinkedin: string | null;
  myConsent: boolean | null;
  theirConsent: boolean | null;
}

const KINDS = ["network", "crush", "bff"] as const;
const KIND_EMOJI: Record<(typeof KINDS)[number], string> = {
  network: "💼",
  crush: "💘",
  bff: "🫶",
};
const pad = (n: number) => String(n).padStart(3, "0");
const HAND = "var(--font-reenie), 'Reenie Beanie', cursive";

export default function RevealAlbum({
  slug,
  viewerId,
  shots,
  initialMatches,
  myTapped,
  tapsClose,
  tapsCloseLabel,
  tapsOpen,
  networkOpen,
  crushOpen,
  isHost,
  toast,
}: {
  slug: string;
  viewerId: string;
  shots: Shot[];
  initialMatches: Match[];
  myTapped: Record<string, string[]>;
  tapsClose: string;
  tapsCloseLabel: string;
  tapsOpen: boolean;
  networkOpen: boolean;
  /** viewer's own crush toggle — off hides every 💘 for them */
  crushOpen: boolean;
  isHost: boolean;
  toast: string | null;
}) {
  const reduced = useReducedMotion();
  const [matches, setMatches] = useState(initialMatches);
  const matchesRef = useRef(initialMatches);
  matchesRef.current = matches;
  const [tapped, setTapped] = useState(myTapped);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const say = (msg: string) => {
    setNotice(msg);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 4500);
  };
  const [query, setQuery] = useState("");
  const [sheet, setSheet] = useState(shots.length > CROWD_SHEET_MIN);
  const [zoom, setZoom] = useState<Shot | null>(null);
  const [toastBusy, setToastBusy] = useState(false);
  const [toastText, setToastText] = useState(toast);

  const visible = query.trim()
    ? shots.filter((s) =>
        s.name.toLowerCase().includes(query.trim().toLowerCase()),
      )
    : shots;

  const doTap = async (toUserId: string, kind: (typeof KINDS)[number]) => {
    setError(null);
    const res = await tapAction(slug, toUserId, kind);
    if (!res.ok) return setError(res.error);
    setTapped((t) => ({
      ...t,
      [toUserId]: [...(t[toUserId] ?? []), kind],
    }));
    const name = shots.find((s) => s.userId === toUserId)?.name ?? "them";
    const match = res.data;
    if (match?.matched && match.connectionId) {
      const id = match.connectionId;
      if (match.connected) {
        // 💼/🫶 — a mutual tap is both yeses; contact lands immediately
        setMatches((ms) => [
          ...ms.filter((m) => m.id !== id),
          {
            id,
            kind,
            otherName: name,
            otherPhone: match.otherPhone ?? null,
            otherLinkedin: match.otherLinkedin ?? null,
            myConsent: true,
            theirConsent: true,
          },
        ]);
        setZoom(null);
        say(`♥ it's mutual — you and @${name} are connected. see the list up top.`);
        return;
      }
      // 💘 — mutual, but the agent still asks both sides before sharing
      setMatches((ms) =>
        ms.some((m) => m.id === id)
          ? ms
          : [
              ...ms,
              {
                id,
                kind,
                otherName: name,
                otherPhone: null,
                otherLinkedin: null,
                myConsent: null,
                theirConsent: true,
              },
            ],
      );
      setZoom(null);
      say(`♥ it's mutual — @${name} tapped you too. answer the ask up top.`);
    } else {
      say(`${KIND_EMOJI[kind]} tap sent ✶ @${name} only finds out if they tap you back`);
    }
  };

  const answer = async (id: string, yes: boolean) => {
    const res = await consentAction(id, yes);
    if (!res.ok) return setError(res.error);
    const d = res.data;
    setMatches((ms) =>
      ms.map((m) =>
        m.id === id
          ? {
              ...m,
              myConsent: yes,
              otherPhone: d?.otherPhone ?? m.otherPhone,
              otherLinkedin: d?.otherLinkedin ?? m.otherLinkedin,
            }
          : m,
      ),
    );
    if (yes)
      say(
        d?.connected
          ? "connected ♥ their contact is in the connected list"
          : "yes sent ✶ it goes through when they say yes too",
      );
  };

  const tapRow = (shot: Shot, size = "h-6 w-6 text-sm") => {
    if (!tapsOpen || shot.userId === viewerId) return null;
    const myTaps = tapped[shot.userId] ?? [];
    return (
      <div className="absolute bottom-1.5 right-1.5 flex gap-1.5">
        {KINDS.map((k, j) => {
          const done = myTaps.includes(k);
          // crush: hidden outright when either side opted out — a greyed
          // heart on one person's print would out their setting
          if (k === "crush" && (!crushOpen || shot.crushOpen === false))
            return null;
          const locked = k === "network" && !networkOpen;
          return (
            <button
              key={k}
              disabled={done || locked}
              aria-label={done ? `${k} tapped` : `tap ${k}`}
              title={locked ? "open network taps in settings (+ linkedin)" : k}
              onClick={(e) => {
                e.stopPropagation();
                doTap(shot.userId, k);
              }}
              className={`flex ${size} items-center justify-center rounded-full border-2 transition-transform ${
                done
                  ? "border-flash bg-flash/90 shadow-[0_0_0_2px_#fafafa]"
                  : locked
                    ? "border-smoke/40 bg-paper/60 opacity-45"
                    : "border-ink bg-paper/90 hover:-translate-y-0.5 hover:scale-110 active:scale-95"
              }`}
              style={done ? { transform: `rotate(${(j - 1) * 10}deg)` } : undefined}
            >
              {KIND_EMOJI[k]}
            </button>
          );
        })}
      </div>
    );
  };

  const pending = matches.filter((m) => m.myConsent === null);
  const connected = matches.filter(
    (m) => m.otherPhone || m.otherLinkedin,
  );
  const [hoursLeft, setHoursLeft] = useState<number | null>(null);

  useEffect(() => {
    setHoursLeft(
      Math.max(0, Math.round((+new Date(tapsClose) - Date.now()) / 3600000)),
    );
  }, [tapsClose]);

  // live matches — the first tapper (and the first yes) shouldn't need a
  // reload to hear back. viewer-scoped poll, paused while the tab is hidden.
  useEffect(() => {
    let stopped = false;
    const pull = async () => {
      if (stopped || document.visibilityState === "hidden") return;
      try {
        const res = await fetch(`/api/events/${slug}/matches`);
        if (!res.ok) return;
        const { matches: fresh } = (await res.json()) as { matches: Match[] };
        if (stopped || !Array.isArray(fresh)) return;
        const prev = matchesRef.current;
        for (const m of fresh) {
          const old = prev.find((p) => p.id === m.id);
          if (!old && m.myConsent === null) {
            say(`♥ it's mutual — @${m.otherName} tapped you too. answer the ask up top.`);
          } else if (
            old &&
            !(old.otherPhone || old.otherLinkedin) &&
            (m.otherPhone || m.otherLinkedin)
          ) {
            say(`connected ♥ @${m.otherName} said yes — they're in the connected list`);
          }
        }
        setMatches(fresh);
      } catch {
        // offline blip — next tick will catch up
      }
    };
    const timer = setInterval(pull, 8000);
    document.addEventListener("visibilitychange", pull);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", pull);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  return (
    <div className="flex flex-col gap-10">
      {/* scarcity is the point — the note doesn't last either */}
      {tapsOpen && hoursLeft !== null && hoursLeft <= 48 && (
        <p className="w-fit border-2 border-ink bg-butter px-3 py-1.5 font-mono text-xs tracking-widest">
          ⏳ taps close in {hoursLeft <= 1 ? "under an hour" : `${hoursLeft}h`} ♥
          shoot your shot
        </p>
      )}
      {/* consent asks — the agent speaking privately to this viewer */}
      {pending.length > 0 && (
        <section className="border-4 border-flash p-4">
          <p className="mb-3 font-mono text-xs tracking-widest text-flash">
            offline (agent) · private
          </p>
          {pending.map((m) => (
            <div key={m.id} className="mb-3">
              <p className="text-sm">
                you and <strong>@{m.otherName}</strong> both tapped{" "}
                <strong>{m.kind}</strong>.{" "}
                {m.kind === "network"
                  ? "comfortable swapping linkedins? nothing moves without two yeses."
                  : "comfortable sharing numbers? nothing moves without two yeses."}
              </p>
              <div className="mt-2 flex gap-2">
                <button
                  onClick={() => answer(m.id, true)}
                  className="border-2 border-ink bg-ink px-4 py-1.5 font-mono text-sm text-paper hover:bg-flash hover:border-flash"
                >
                  yes, share
                </button>
                <button
                  onClick={() => answer(m.id, false)}
                  className="border-2 border-ink/40 px-4 py-1.5 font-mono text-sm text-smoke hover:border-ink"
                >
                  no
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {connected.length > 0 && (
        <section className="border-2 border-ink p-3">
          <p className="mb-2 font-mono text-[10px] tracking-widest text-smoke">
            connected <span className="text-ink">✶</span> you both said yes
            {connected.length > 1 && (
              <span className="tnum ml-1 text-ink">{connected.length}</span>
            )}
          </p>
          <ul
            className={
              connected.length > 6
                ? "grid grid-cols-2 gap-x-3 gap-y-1 sm:grid-cols-3"
                : "flex flex-col gap-1"
            }
          >
            {connected.map((m) => (
              <li key={m.id} className="min-w-0 leading-tight">
                <span className="font-mono text-[11px] font-bold lowercase">
                  @{m.otherName}
                </span>{" "}
                {m.otherLinkedin ? (
                  <a
                    href={m.otherLinkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="cta-underline font-mono text-[10px] font-normal"
                  >
                    in →
                  </a>
                ) : m.otherPhone ? (
                  <a
                    href={`sms:${m.otherPhone.startsWith("+") ? m.otherPhone : `+${m.otherPhone}`}`}
                    className="cta-underline font-mono text-[10px] font-normal"
                  >
                    text →
                  </a>
                ) : null}{" "}
                <span className="font-mono text-[9px] text-smoke">({m.kind})</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* your taps, one row — jump straight back to the people you chose */}
      {Object.keys(tapped).length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[10px] tracking-widest text-smoke">
            you tapped
          </span>
          {shots
            .filter((s) => (tapped[s.userId] ?? []).length > 0)
            .map((s) => (
              <button
                key={s.userId}
                onClick={() => setZoom(s)}
                className="flex items-center gap-1 border-2 border-ink bg-paper px-2 py-0.5 font-mono text-[11px] lowercase transition-colors hover:bg-ink hover:text-paper"
              >
                @{s.name}
                <span aria-hidden>
                  {(tapped[s.userId] ?? [])
                    .map((k) => KIND_EMOJI[k as (typeof KINDS)[number]])
                    .join("")}
                </span>
              </button>
            ))}
        </div>
      )}

      {/* big rooms need a finder — small ones don't */}
      {shots.length > CROWD_SHEET_MIN && (
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`find someone (${shots.length} shots)`}
          className="w-full max-w-xs border-2 border-ink bg-paper px-3 py-2 font-mono text-sm outline-none focus:border-flash"
        />
      )}

      {/* the album — every shot develops at once, as instant film */}
      {shots.length === 0 ? (
        <p className="font-quote italic text-smoke">
          blank roll. show up next time.
        </p>
      ) : visible.length === 0 ? (
        <p className="font-quote italic text-smoke">nobody by that name.</p>
      ) : (
        sheet ? (
        <CrowdContactSheet
          guests={visible.map((sh) => ({
            userId: sh.userId,
            name: sh.name,
            guestNumber: sh.guestNumber,
            hasAvatar: true,
            soft: false,
            checkedIn: false,
            shotSrc: sh.shotData,
            tapped: (tapped[sh.userId] ?? []).length > 0,
            onClick: () => setZoom(sh),
          }))}
        />
        ) : (
        <div className="grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-4">
          {visible.map((s, i) => (
            <motion.figure
              key={s.userId}
              initial={
                reduced
                  ? false
                  : { opacity: 0, filter: "grayscale(1) blur(6px) contrast(1.4)" }
              }
              /* settle at full color — the film grade is already baked into
                 the jpeg; a lingering grayscale just reads as faded */
              animate={{ opacity: 1, filter: "grayscale(0) blur(0px) contrast(1)" }}
              transition={{
                duration: 1.1,
                delay: reduced ? 0 : Math.min(i * 0.04, 1),
                ease: "easeOut",
              }}
              className="polaroid-film relative cursor-pointer"
              data-size="sm"
              onClick={() => setZoom(s)}
            >
              <div className="polaroid-shell flex flex-col">
                <div className="polaroid-photo relative overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={s.shotData}
                    alt={`${s.name}'s one shot`}
                    className="aspect-[3/4] w-full object-cover"
                  />
                  <div aria-hidden className="polaroid-digicam-haze" />
                  <div aria-hidden className="polaroid-digicam-tint" />
                  {tapRow(s)}
                </div>

                {/* handwritten film band ✶ name, №, and the dedication */}
                <figcaption className="polaroid-band flex min-h-[1.35rem] flex-col items-center justify-center px-0.5 pb-0.5 pt-0.5">
                  <span className="flex max-w-full items-baseline gap-1">
                    <span
                      className="polaroid-caption min-w-0 truncate leading-none text-[#2c241c]"
                      style={{ fontFamily: HAND, fontSize: 14 }}
                    >
                      @{s.name}
                    </span>
                    <span
                      className="polaroid-date shrink-0 leading-none text-[#6a6258]"
                      style={{ fontFamily: HAND, fontSize: 10 }}
                    >
                      № {pad(s.guestNumber)}
                    </span>
                  </span>
                  {s.shotNote && (
                    <span
                      className="polaroid-date w-full truncate text-center leading-tight text-[#4a4238]"
                      style={{ fontFamily: HAND, fontSize: 11 }}
                    >
                      &ldquo;{s.shotNote}&rdquo;
                    </span>
                  )}
                </figcaption>
              </div>
            </motion.figure>
          ))}
        </div>
        )
      )}

      {/* the lightbox ✶ one polaroid, big, with the stickers */}
      {zoom && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-6"
          onClick={() => setZoom(null)}
          role="dialog"
          aria-modal
        >
          <figure
            className="polaroid-film w-full max-w-xs"
            data-size="lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="polaroid-shell flex flex-col">
              <div className="polaroid-photo relative overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={zoom.shotData}
                  alt={`${zoom.name}'s one shot`}
                  className="aspect-[3/4] w-full object-cover"
                />
                <div aria-hidden className="polaroid-digicam-haze" />
                <div aria-hidden className="polaroid-digicam-tint" />
                {tapRow(zoom, "h-8 w-8 text-base")}
              </div>
              <figcaption className="polaroid-band flex min-h-[2rem] flex-col items-center justify-center px-1.5 pb-0.5 pt-0.5">
                <span className="flex max-w-full items-baseline gap-1.5">
                  <span
                    className="polaroid-caption min-w-0 truncate leading-none text-[#2c241c]"
                    style={{ fontFamily: HAND, fontSize: 20 }}
                  >
                    @{zoom.name}
                  </span>
                  <span
                    className="polaroid-date shrink-0 leading-none text-[#6a6258]"
                    style={{ fontFamily: HAND, fontSize: 13 }}
                  >
                    № {pad(zoom.guestNumber)}
                  </span>
                </span>
                {zoom.shotNote && (
                  <span
                    className="polaroid-date max-w-full truncate text-center leading-tight text-[#4a4238]"
                    style={{ fontFamily: HAND, fontSize: 14 }}
                  >
                    &ldquo;{zoom.shotNote}&rdquo;
                  </span>
                )}
              </figcaption>
            </div>
            <button
              onClick={() => setZoom(null)}
              className="mx-auto mt-3 block border-2 border-paper px-4 py-1.5 font-mono text-xs text-paper hover:bg-paper hover:text-ink"
            >
              close ✕
            </button>
          </figure>
        </div>
      )}

      {error && <p className="text-sm text-vermilion">{error}</p>}

      {/* ephemeral feedback — floats above everything, lightbox included */}
      {notice && (
        <div className="pointer-events-none fixed inset-x-0 bottom-6 z-60 flex justify-center px-6">
          <motion.p
            key={notice}
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 22 }}
            role="status"
            className="border-2 border-ink bg-butter px-4 py-2 text-center font-mono text-xs tracking-wide text-night shadow-[3px_3px_0_var(--color-ink)]"
          >
            {notice}
          </motion.p>
        </div>
      )}

      {/* the toast ♥ the host's one broadcast, stamped under the album */}
      {toastText ? (
        <p className="border-2 border-ink bg-butter/50 px-4 py-3 text-center">
          <span className="font-mono text-[10px] tracking-[0.3em] text-smoke">
            ♥ from the host
          </span>
          <span
            className="mt-1 block text-xl leading-snug text-ink"
            style={{ fontFamily: HAND }}
          >
            &ldquo;{toastText}&rdquo;
          </span>
        </p>
      ) : isHost ? (
        <button
          onClick={async () => {
            const body = window.prompt(
              "one toast, printed under the album for everyone ♥",
            );
            if (!body?.trim()) return;
            setToastBusy(true);
            const res = await hostToastAction(slug, body);
            setToastBusy(false);
            if (!res.ok) return setError(res.error);
            setToastText(body.trim());
            say("♥ toast raised — printed under the album for everyone");
          }}
          disabled={toastBusy}
          className="w-fit border-2 border-ink bg-butter px-4 py-2 font-mono text-xs tracking-wide transition-colors hover:bg-ink hover:text-paper disabled:opacity-50"
        >
          ♥ raise a toast to the room
        </button>
      ) : null}

      <p className="font-mono text-xs tracking-widest text-smoke">
        {tapsOpen
          ? `taps are double-blind. they close ${tapsCloseLabel}.`
          : "the taps window has closed."}
      </p>
    </div>
  );
}
