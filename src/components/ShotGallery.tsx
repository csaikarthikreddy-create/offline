import Polaroid from "./Polaroid";
import SectionLabel from "./SectionLabel";
import { seasonOf } from "@/lib/stamps";

/** Your film roll, full size — the same shots the profile shows as tiny
 *  strips, here as real polaroids grouped into seasons and numbered as
 *  episodes (ep 01 = the first hang of that season). Only nights you shared
 *  are visible to anyone else (enforced at the API when served). */

type Shot = {
  rsvpId: string;
  eventTitle: string;
  shotAt?: Date | string | null;
};

export default function ShotGallery({ shots }: { shots: Shot[] }) {
  if (shots.length === 0)
    return (
      <p className="font-quote italic text-smoke">
        no shots yet. check in, take your one shot, and it lands here.
      </p>
    );

  // group into seasons; number episodes within each season chronologically
  const when = (s: Shot) => (s.shotAt ? +new Date(s.shotAt) : 0);
  const chrono = [...shots].sort((a, b) => when(a) - when(b));

  const seasons: { key: string; shots: (Shot & { ep: number })[] }[] = [];
  for (const s of chrono) {
    const key = s.shotAt ? seasonOf(new Date(s.shotAt)) : "undated";
    let g = seasons.find((x) => x.key === key);
    if (!g) {
      g = { key, shots: [] };
      seasons.push(g);
    }
    g.shots.push({ ...s, ep: g.shots.length + 1 });
  }
  // newest season first; newest episode first within it
  seasons.reverse();

  return (
    <div className="flex flex-col gap-8">
      <p className="font-quote text-sm italic text-smoke">
        one frame a night ✶ people only see the hangs you shared.
      </p>
      {seasons.map(({ key, shots: eps }) => (
        <section key={key}>
          <SectionLabel note={`${eps.length} ${eps.length === 1 ? "ep" : "eps"}`}>
            {key}
          </SectionLabel>
          <div className="flex flex-wrap items-start gap-4">
            {[...eps].reverse().map((s) => (
              <figure key={s.rsvpId} className="relative shrink-0">
                <span className="absolute -left-1.5 -top-1.5 z-10 border-2 border-ink bg-ink px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-widest text-paper">
                  ep {String(s.ep).padStart(2, "0")}
                </span>
                <Polaroid
                  src={`/api/shot/${s.rsvpId}`}
                  caption={s.eventTitle}
                  date={s.shotAt}
                  size="md"
                />
              </figure>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
