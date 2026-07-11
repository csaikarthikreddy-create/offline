"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { stampAction } from "@/app/actions";
import UserAvatar from "./UserAvatar";

type QueueGuest = {
  userId: string;
  name: string;
  guestNumber: number;
  hasAvatar: boolean;
  via: string | null;
};

/** Host's door screen: rotating QR + stamp queue.
 *  Guests knock by scanning; host taps their face to let them in. */
export default function DoorQR({ slug }: { slug: string }) {
  const [data, setData] = useState<{
    svg: string;
    secondsLeft: number;
    secretCode: string;
    queue: QueueGuest[];
  } | null>(null);
  const [denied, setDenied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const load = useCallback(async () => {
    const res = await fetch(`/api/qr/${slug}`, { cache: "no-store" });
    if (res.status === 403) return setDenied(true);
    if (res.ok) setData(await res.json());
  }, [slug]);

  useEffect(() => {
    load();
    const id = setInterval(load, 3000);
    return () => clearInterval(id);
  }, [load]);

  const stamp = (userId: string) => {
    setError(null);
    startTransition(async () => {
      const res = await stampAction(slug, userId);
      if (!res.ok) setError(res.error);
      await load();
    });
  };

  if (denied)
    return (
      <p className="font-quote italic text-smoke">
        the door screen is for the host&apos;s phone only.
      </p>
    );
  if (!data)
    return (
      <p className="animate-pulse font-mono text-sm text-smoke">
        cutting the stencil…
      </p>
    );

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col items-center gap-4">
        <div
          className="w-full max-w-xs border-4 border-ink p-3 [&_svg]:h-auto [&_svg]:w-full"
          dangerouslySetInnerHTML={{ __html: data.svg }}
        />
        <p className="tnum font-mono text-xs tracking-widest text-smoke">
          rotates in {data.secondsLeft}s · they knock, you stamp
        </p>
        <div className="border-2 border-ink px-4 py-2 text-center">
          <p className="font-mono text-[9px] tracking-[0.2em] text-smoke">
            no camera? they type this
          </p>
          <p className="font-mono text-xl font-bold leading-none tracking-widest">
            {data.secretCode}
          </p>
        </div>
      </div>

      <section>
        <p className="font-mono text-[10px] tracking-[0.3em] text-smoke">
          <span className="text-ink">✶</span> at the door
        </p>
        {data.queue.length === 0 ? (
          <p className="mt-3 font-quote italic text-smoke">nobody knocking</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {data.queue.map((g) => (
              <li
                key={g.userId}
                className="flex items-center gap-3 border-2 border-ink px-3 py-2"
              >
                <UserAvatar
                  userId={g.userId}
                  label={`@${g.name}`}
                  hasAvatar={g.hasAvatar}
                  size={40}
                  checkedIn={false}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">@{g.name}</p>
                  <p className="font-mono text-[10px] tracking-widest text-smoke">
                    via {g.via ?? "door"}
                  </p>
                </div>
                <button
                  disabled={pending}
                  onClick={() => stamp(g.userId)}
                  className="shrink-0 border-2 border-ink bg-ink px-3 py-1.5 font-mono text-xs tracking-wide text-paper transition-colors hover:border-flash hover:bg-flash disabled:opacity-50"
                >
                  stamp →
                </button>
              </li>
            ))}
          </ul>
        )}
        {error && <p className="mt-2 text-sm text-vermilion">{error}</p>}
      </section>
    </div>
  );
}
