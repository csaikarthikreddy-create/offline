"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { tapAction, consentAction } from "@/app/actions";
/** The morning after: every One Shot develops at once (staggered grain→image),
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
const pad = (n: number) => String(n).padStart(3, "0");

export default function RevealAlbum({
  slug,
  viewerId,
  shots,
  initialMatches,
  myTapped,
  tapsClose,
  tapsOpen,
  networkOpen,
}: {
  slug: string;
  viewerId: string;
  shots: Shot[];
  initialMatches: Match[];
  myTapped: Record<string, string[]>;
  tapsClose: string;
  tapsOpen: boolean;
  networkOpen: boolean;
}) {
  const reduced = useReducedMotion();
  const [matches, setMatches] = useState(initialMatches);
  const [tapped, setTapped] = useState(myTapped);
  const [error, setError] = useState<string | null>(null);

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

  return (
    <div className="flex flex-col gap-10">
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
                  className="border-2 border-hairline px-4 py-1.5 font-mono text-sm text-smoke hover:border-ink"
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

      {/* the album — every shot develops at once */}
      {shots.length === 0 ? (
        <p className="font-quote italic text-smoke">
          blank roll. show up next time.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {shots.map((s, i) => (
            <motion.figure
              key={s.userId}
              initial={
                reduced
                  ? false
                  : { opacity: 0, filter: "grayscale(1) blur(6px) contrast(1.4)" }
              }
              animate={{ opacity: 1, filter: "grayscale(0.25) blur(0px) contrast(1.05)" }}
              transition={{
                duration: 1.1,
                delay: reduced ? 0 : Math.min(i * 0.04, 1),
                ease: "easeOut",
              }}
              className="border-2 border-ink bg-ink"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={s.shotData}
                alt={`${s.name}'s one shot`}
                className="aspect-[3/4] w-full object-cover"
              />
              <figcaption className="px-2 py-1.5">
                <span className="block truncate font-mono text-xs text-paper">
                  № {pad(s.guestNumber)} {s.name}
                </span>
              </figcaption>
              {tapsOpen && s.userId !== viewerId && (
                <div className="flex divide-x-2 divide-ink border-t-2 border-ink bg-paper">
                  {KINDS.map((k) => {
                    const done = tapped[s.userId]?.includes(k);
                    const locked = k === "network" && !networkOpen;
                    return (
                      <button
                        key={k}
                        disabled={done || locked}
                        title={
                          locked
                            ? "open network taps in settings (+ linkedin)"
                            : undefined
                        }
                        onClick={() => doTap(s.userId, k)}
                        className={`flex-1 py-1.5 font-mono text-[10px] tracking-wide transition-colors ${
                          done
                            ? "bg-ink text-paper"
                            : locked
                              ? "cursor-not-allowed text-smoke/50"
                              : "hover:bg-flash hover:text-paper"
                        }`}
                      >
                        {done ? `${k} ✓` : k}
                      </button>
                    );
                  })}
                </div>
              )}
            </motion.figure>
          ))}
        </div>
      )}

      {error && <p className="text-sm text-vermilion">{error}</p>}

      <p className="font-mono text-xs tracking-widest text-smoke">
        {tapsOpen
          ? `taps are double-blind. they close ${new Date(tapsClose)
              .toLocaleDateString("en-US", { weekday: "long", hour: "numeric" })
              .toLowerCase()}.`
          : "the taps window has closed."}
      </p>
    </div>
  );
}
