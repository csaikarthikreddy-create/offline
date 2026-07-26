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

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="cta-underline mt-4 font-mono text-[10px] tracking-widest text-smoke"
      >
        ✶ recast yourself ({shots.length} stills)
      </button>

      {/* the casting booth — a real modal, not an inline unfold */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="recast yourself"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <button
            aria-label="close"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-ink/50"
          />
          <div className="relative max-h-[80vh] w-full max-w-lg overflow-y-auto border-2 border-ink bg-paper p-4 shadow-[6px_6px_0_var(--color-butter)]">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-ink">
                ✶ recast yourself
              </p>
              <button
                onClick={() => setOpen(false)}
                className="border-2 border-ink px-2 py-1 font-mono text-xs transition-colors hover:bg-ink hover:text-paper"
              >
                ✕
              </button>
            </div>
            <p className="mb-3 font-quote text-sm italic text-smoke">
              pick the still that gets to be your face.
            </p>
            <div className="flex flex-wrap items-start gap-3">
              {shots.map((s) => {
                const active = s.rsvpId === currentRsvpId;
                const src = s.selfieData ?? s.shotData;
                return (
                  <button
                    key={s.rsvpId}
                    disabled={busy !== null}
                    onClick={async () => {
                      await pick(s.rsvpId);
                      setOpen(false);
                    }}
                    title={active ? "your current still" : `recast as ${s.eventTitle}`}
                    className={`relative transition-transform active:scale-95 ${
                      busy === s.rsvpId ? "animate-pulse" : ""
                    } ${
                      active
                        ? "ring-2 ring-flash ring-offset-2 ring-offset-paper"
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
                      <span className="absolute -right-1.5 -top-1.5 bg-flash px-1 py-0.5 font-mono text-[10px] font-bold text-paper">
                        you
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
