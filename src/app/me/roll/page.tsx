import { redirect } from "next/navigation";
import { getUser } from "@/lib/session";
import { myEvents, visibleShots, developingShotCount } from "@/lib/services";
import { db } from "@/lib/db";
import ProfileBack from "@/components/ProfileBack";
import SectionLabel from "@/components/SectionLabel";
import FilmRolls, { type Frame } from "@/components/FilmRolls";

export const dynamic = "force-dynamic";

/** Your film — the full archive, as actual rolls (12 frames each, grouped
 *  into seasons you can retitle), not a wall of polaroids. This is the one
 *  place that scales: a heavy year is just more rolls, still compact. */
export default async function FilmRollPage() {
  const user = await getUser();
  if (!user) redirect("/");

  const [events, shots, developing, rollRows] = await Promise.all([
    myEvents(user.id),
    visibleShots(user.id, user.id),
    developingShotCount(user.id),
    db.roll.findMany({ where: { userId: user.id } }),
  ]);

  // every past night you actually walked into (or ran), oldest first — the
  // film is exposed in the order you lived it
  const chrono = events
    .filter(
      (e) =>
        +e.startsAt < Date.now() &&
        (e.hostId === user.id ||
          e.rsvps.some((r) => r.userId === user.id && r.checkedInAt)),
    )
    .sort((a, b) => +a.startsAt - +b.startsAt);

  const shotByEvent = new Map(shots.map((s) => [s.eventId, s.shotData]));
  const rollFrames: Frame[] = chrono.map((e) => ({
    eventId: e.id,
    slug: e.slug,
    title: e.title,
    startsAt: e.startsAt.toISOString(),
    shotSrc: shotByEvent.get(e.id) ?? null,
  }));
  const rollNames = Object.fromEntries(rollRows.map((r) => [r.index, r.name]));

  return (
    <main className="mx-auto flex flex-1 w-full max-w-xl flex-col px-5 py-10 lg:max-w-6xl lg:px-10">
      <ProfileBack />
      <SectionLabel note="tap a frame to relive it">your film</SectionLabel>
      {rollFrames.length === 0 ? (
        <p className="font-quote italic text-smoke">
          no film yet. check in, take your one shot, and it lands on the roll.
        </p>
      ) : (
        <>
          <p className="mb-4 font-quote text-sm italic text-smoke">
            one frame a night ✶ people only see the hangs you shared.
          </p>
          <FilmRolls frames={rollFrames} rollNames={rollNames} />
        </>
      )}
      {developing > 0 && (
        <p className="mt-6 w-fit border-2 border-dashed border-ink/40 bg-paper/60 px-3 py-1.5 font-mono text-[10px] tracking-widest text-smoke">
          {developing} in the darkroom ✶ shots develop 12h after the hang
        </p>
      )}
    </main>
  );
}
