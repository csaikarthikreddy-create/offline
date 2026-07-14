"use client";

import { useCallback, useEffect, useState } from "react";

/** Host's door screen: rotating QR + fallback code for guests to check in. */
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
    const id = setInterval(load, 3000);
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
    <div className="flex flex-col items-center gap-4">
      <div
        className="w-full max-w-xs border-4 border-ink p-3 [&_svg]:h-auto [&_svg]:w-full"
        dangerouslySetInnerHTML={{ __html: data.svg }}
      />
      <p className="tnum font-mono text-xs tracking-widest text-smoke">
        rotates in {data.secondsLeft}s · scan to check in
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
  );
}
