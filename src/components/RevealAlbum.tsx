"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { tapAction, consentAction } from "@/app/actions";
/** 12h after start: every One Shot develops at once (staggered grain→image),
 *  then taps — network / crush / bff, double-blind, numbers shared only
 *  after the agent gets a yes from both. */

interface Shot {
  userId: string;
  name: string;
  guestNumber: number;
  shotData: string;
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
}) {
  const reduced = useReducedMotion();
  const [matches, setMatches] = useState(initialMatches);
  const [tapped, setTapped] = useState(myTapped);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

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
    // a mutual tap may have created a match — cheap refresh
    location.reload();
  };

  const answer = async (id: string, yes: boolean) => {
    const res = await consentAction(id, yes);
    if (!res.ok) return setError(res.error);
    setMatches((ms) =>
      ms.map((m) => (m.id === id ? { ...m, myConsent: yes } : m)),
    );
    if (yes) location.reload();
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

  return (
    <div className="flex flex-col gap-10">
      {/* scarcity is the point — the note doesn't last either */}
      {tapsOpen && hoursLeft !== null && hoursLeft <= 48 && (
        <p className="w-fit border-2 border-ink bg-butter px-3 py-1.5 font-mono text-xs tracking-widest">
          ⏳ taps close in {hoursLeft <= 1 ? "under an hour" : `${hoursLeft}h`} —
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
        <section className="border-2 border-ink p-4">
          <p className="mb-2 font-mono text-xs tracking-widest text-smoke">
            connected <span className="text-ink">✶</span> you both said yes
          </p>
          {connected.map((m) => (
            <p key={m.id} className="text-lg font-bold">
              @{m.otherName}{" "}
              {m.otherLinkedin ? (
                <a
                  href={m.otherLinkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="cta-underline font-mono text-base font-normal"
                >
                  linkedin →
                </a>
              ) : (
                <span className="font-mono text-base font-normal">
                  {m.otherPhone}
                </span>
              )}{" "}
              <span className="font-mono text-xs text-smoke">({m.kind})</span>
            </p>
          ))}
        </section>
      )}

      {/* big rooms need a finder — small ones don't */}
      {shots.length > 12 && (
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
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
          {visible.map((s, i) => {
            const myTaps = tapped[s.userId] ?? [];
            return (
              <motion.figure
                key={s.userId}
                initial={
                  reduced
                    ? false
                    : { opacity: 0, filter: "grayscale(1) blur(6px) contrast(1.4)" }
                }
                animate={{ opacity: 1, filter: "grayscale(0.1) blur(0px) contrast(1.02)" }}
                transition={{
                  duration: 1.1,
                  delay: reduced ? 0 : Math.min(i * 0.04, 1),
                  ease: "easeOut",
                }}
                className="polaroid-film relative"
                data-size="md"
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

                    {/* taps = stickers you slap on the photo */}
                    {tapsOpen && s.userId !== viewerId && (
                      <div className="absolute bottom-1.5 right-1.5 flex gap-1.5">
                        {KINDS.map((k, j) => {
                          const done = myTaps.includes(k);
                          const locked = k === "network" && !networkOpen;
                          return (
                            <button
                              key={k}
                              disabled={done || locked}
                              aria-label={done ? `${k} tapped` : `tap ${k}`}
                              title={
                                locked
                                  ? "open network taps in settings (+ linkedin)"
                                  : k
                              }
                              onClick={() => doTap(s.userId, k)}
                              className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-base transition-transform ${
                                done
                                  ? "border-flash bg-flash/90 shadow-[0_0_0_2px_#fafafa]"
                                  : locked
                                    ? "border-smoke/40 bg-paper/60 opacity-45"
                                    : "border-ink bg-paper/90 hover:-translate-y-0.5 hover:scale-110 active:scale-95"
                              }`}
                              style={
                                done
                                  ? { transform: `rotate(${(j - 1) * 10}deg)` }
                                  : undefined
                              }
                            >
                              {KIND_EMOJI[k]}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* handwritten film band */}
                  <figcaption className="polaroid-band flex min-h-[1.9rem] items-baseline justify-center gap-1.5 px-1 pb-0.5 pt-0.5">
                    <span
                      className="polaroid-caption truncate leading-none text-[#2c241c]"
                      style={{ fontFamily: HAND, fontSize: 20 }}
                    >
                      @{s.name}
                    </span>
                    <span
                      className="polaroid-date leading-none text-[#6a6258]"
                      style={{ fontFamily: HAND, fontSize: 13 }}
                    >
                      № {pad(s.guestNumber)}
                    </span>
                  </figcaption>
                </div>
              </motion.figure>
            );
          })}
        </div>
      )}

      {error && <p className="text-sm text-vermilion">{error}</p>}

      <p className="font-mono text-xs tracking-widest text-smoke">
        {tapsOpen
          ? `taps are double-blind. they close ${tapsCloseLabel}.`
          : "the taps window has closed."}
      </p>
    </div>
  );
}
