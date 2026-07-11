"use client";

import { useCallback, useEffect, useState } from "react";

/** Host's door screen: rotating QR (30s windows) + typed-code fallback.
 *  Any phone scans the QR → lands on /checkin with a valid token. */
export default function DoorQR({ slug }: { slug: string }) {
  const [data, setData] = useState<{
    svg: string;
    secondsLeft: number;
    secretCode: string;
  } | null>(null);
  const [denied, setDenied] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/qr/${slug}`, { cache: "no-store" });
    if (res.status === 403) return setDenied(true);
    if (res.ok) setData(await res.json());
  }, [slug]);

  useEffect(() => {
    load();
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, [load]);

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
    <div className="flex flex-col items-center gap-6">
      <div
        className="w-full max-w-xs border-4 border-ink p-3 [&_svg]:h-auto [&_svg]:w-full"
        dangerouslySetInnerHTML={{ __html: data.svg }}
      />
      <p className="tnum font-mono text-xs tracking-widest text-smoke">
        rotates in {data.secondsLeft}s — screenshots won&apos;t work for long
      </p>
      <div className="border-2 border-ink px-6 py-4 text-center">
        <p className="font-mono text-xs tracking-widest text-smoke">
          no camera? they type this
        </p>
        <p className="font-mono text-3xl font-bold tracking-widest">
          {data.secretCode}
        </p>
      </div>
    </div>
  );
}
