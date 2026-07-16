"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { setAvatarAction } from "@/app/actions";
import Polaroid from "./Polaroid";

/** Pick which one shot is your face. default = latest; tap to wear another. */
export default function FacePicker({
  shots,
  currentRsvpId,
}: {
  shots: {
    rsvpId: string;
    eventTitle: string;
    shotAt?: Date | string | null;
    shotData: string;
    selfieData: string | null;
  }[];
  currentRsvpId: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  // rare action, big footprint — folded until asked for
  const [open, setOpen] = useState(false);

  if (shots.length <= 1) return null;

  const pick = async (rsvpId: string) => {
    setBusy(rsvpId);
    await setAvatarAction(rsvpId);
    setBusy(null);
    router.refresh();
  };

  if (!open)
    return (
      <button
        onClick={() => setOpen(true)}
        className="cta-underline mt-4 font-mono text-[10px] tracking-widest text-smoke"
      >
        ✶ recast yourself ({shots.length} stills)
      </button>
    );

  return (
    <div className="mt-4">
      <p className="mb-2 flex items-center gap-3 font-mono text-[10px] tracking-widest text-smoke">
        <span>
          <span className="text-ink">✶</span> recast yourself — pick a still
        </span>
        <button onClick={() => setOpen(false)} className="cta-underline">
          that&apos;s a wrap
        </button>
      </p>
      <div className="flex flex-wrap items-start gap-3">
        {shots.map((s) => {
          const active = s.rsvpId === currentRsvpId;
          const src = s.selfieData ?? s.shotData;
          return (
            <button
              key={s.rsvpId}
              disabled={busy !== null}
              onClick={() => pick(s.rsvpId)}
              title={active ? "your current still" : `recast as ${s.eventTitle}`}
              className={`relative transition-transform active:scale-95 ${
                active
                  ? "ring-2 ring-vermilion ring-offset-2 ring-offset-paper"
                  : ""
              }`}
            >
              <Polaroid
                src={src}
                caption={s.eventTitle}
                date={s.shotAt}
                size="sm"
                flat
              />
              {active && (
                <span className="absolute -right-1.5 -top-1.5 bg-vermilion px-1 py-0.5 font-mono text-[10px] font-bold text-paper">
                  you
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
