import { redirect } from "next/navigation";
import Link from "next/link";
import { getUser } from "@/lib/session";
import {
  myEvents,
  myConnections,
  visibleShots,
  userFace,
  ensureAvatar,
  remintUsernameIfNeeded,
  memberNumberFor,
} from "@/lib/services";
import { faceSeed } from "@/lib/faces";
import { fmtMonth } from "@/lib/dates";
import { personalInk } from "@/lib/design-spec";
import EmptyPrompt from "@/components/EmptyPrompt";
import SectionLabel from "@/components/SectionLabel";
import ProfileSettings from "@/components/ProfileSettings";
import Polaroid from "@/components/Polaroid";
import FaceStamp from "@/components/FaceStamp";
import FacePicker from "@/components/FacePicker";
import SeasonRecord from "@/components/SeasonRecord";
import { type Frame } from "@/components/FilmRolls";
import { stampsFor, seasonOf, weekStreak } from "@/lib/stamps";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/** The profile — polaroid face + doors to your roll, nights, people. */
export default async function MePage() {
  let user = await getUser();
  if (!user) redirect("/");

  user = (await remintUsernameIfNeeded(user.id)) ?? user;
  await ensureAvatar(user.id);

  const [events, connections, shots, face, memberNo] = await Promise.all([
    myEvents(user.id),
    myConnections(user.id),
    visibleShots(user.id, user.id),
    userFace(user.id),
    memberNumberFor(user.id),
  ]);
  // the stamp wall: every past night you actually walked into (or ran)
  const stamped = events
    .filter(
      (e) =>
        +e.startsAt < Date.now() &&
        (e.hostId === user.id ||
          e.rsvps.some((r) => r.userId === user.id && r.checkedInAt)),
    )
    .sort((a, b) => +b.startsAt - +a.startsAt);

  // the game layer, all derived: stamps from circumstances, rolls from
  // showing up 12 times, titles from the db (or the season as fallback)
  const chrono = [...stamped].sort((a, b) => +a.startsAt - +b.startsAt);
  // momentum — consecutive weeks you've shown up (grace for this week)
  const streak = weekStreak(stamped.map((e) => e.startsAt));
  const shotByEvent = new Map(shots.map((s) => [s.eventId, s.shotData]));
  const rollFrames: Frame[] = chrono.map((e) => ({
    eventId: e.id,
    slug: e.slug,
    title: e.title,
    startsAt: e.startsAt.toISOString(),
    shotSrc: shotByEvent.get(e.id) ?? null,
  }));
  const stamps = stampsFor(
    chrono.map((e) => ({
      eventId: e.id,
      title: e.title,
      startsAt: e.startsAt,
      guestNumber:
        e.rsvps.find((r) => r.userId === user.id)?.guestNumber ?? null,
      isHost: e.hostId === user.id,
    })),
    memberNo,
  );
  const rollRows = await db.roll.findMany({ where: { userId: user.id } });
  const rollNames = Object.fromEntries(rollRows.map((r) => [r.index, r.name]));

  // cast bucketed by the season you met them — the record scopes to one
  // season at a time, so its numbers must too
  const castBySeason: Record<string, number> = {};
  for (const c of connections) {
    const key = seasonOf(new Date(c.eventAt));
    castBySeason[key] = (castBySeason[key] ?? 0) + 1;
  }

  // upcoming plans by season — a current season starts sparse (the record
  // is the past), so its hangs tile also counts what's on the calendar,
  // and it never reads empty when you've got plans
  const upcomingBySeason: Record<string, number> = {};
  for (const e of events) {
    if (+e.startsAt > Date.now()) {
      const key = seasonOf(e.startsAt);
      upcomingBySeason[key] = (upcomingBySeason[key] ?? 0) + 1;
    }
  }

  const fresh = await getUser();
  const avatarRsvpId = fresh?.avatarRsvpId ?? user.avatarRsvpId;

  return (
    <main className="mx-auto flex flex-1 w-full max-w-xl flex-col px-5 py-6 sm:py-10 lg:max-w-6xl lg:px-10 lg:py-14">
      <header className="flex flex-1 flex-col">
        {/* identity — face, name, member line: one cluster, said once */}
        <div className="flex items-start justify-between gap-3">
          {/* center the name + tiles against the polaroid so the block reads
              balanced — no dead space beside the caption */}
          <div className="flex min-w-0 flex-1 items-center gap-4 sm:gap-6">
            {face ? (
              /* ?v busts the browser cache the instant a new face is
                 pinned — same route, new URL, no stale polaroid */
              <Polaroid
                src={`/api/avatar/${user.id}?v=${face.rsvpId}`}
                caption={face.eventTitle}
                date={face.shotAt}
                size="md"
                alt={`@${user.name}`}
              />
            ) : (
              <div className="stamp flex h-36 w-28 shrink-0 items-center justify-center bg-paper p-2">
                <FaceStamp
                  guestNumber={faceSeed(user.id)}
                  soft={false}
                  checkedIn={false}
                  label={`@${user.name}`}
                  size={72}
                />
              </div>
            )}
            <div className="min-w-0">
              <div className="relative w-fit max-w-full">
                <span
                  aria-hidden
                  className="echo crayon absolute inset-0 select-none text-3xl font-extrabold lowercase leading-[0.95] tracking-tighter sm:text-5xl"
                  style={{
                    fontFamily: "var(--font-display)",
                    fontWeight: 800,
                    transform: "translate(3px, 2px)",
                    // hot-pink misprint echo — same as the logo wordmark
                    WebkitTextStroke: "1.5px var(--color-pink)",
                  }}
                >
                  @{user.name}
                </span>
                <h1
                  className="relative break-words text-3xl font-extrabold lowercase leading-[0.95] tracking-tighter text-ink sm:text-5xl"
                  style={{ fontFamily: "var(--font-display)", fontWeight: 800 }}
                >
                  @{user.name}
                </h1>
              </div>
              <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[10px] tracking-[0.2em] text-smoke">
                <span className="tnum whitespace-nowrap text-ink">
                  member № {String(memberNo).padStart(4, "0")}
                </span>
                <span className="whitespace-nowrap">
                  since {fmtMonth(user.createdAt)}
                </span>
                <span
                  aria-label="your ink"
                  title="your ink"
                  className="crayon inline-block h-2.5 w-2.5 rounded-full"
                  style={{ background: personalInk(user.name) }}
                />
              </p>
              {streak >= 2 && (
                <p className="mt-2 w-fit border-2 border-ink bg-alarm/10 px-2 py-0.5 font-mono text-[11px] font-bold tracking-widest text-alarm">
                  🔥 {streak}-week streak
                </p>
              )}
              {!face && (
                <p className="mt-2 font-quote text-sm italic text-smoke">
                  your doodle until you take a one shot.
                </p>
              )}
              <FacePicker shots={shots} currentRsvpId={avatarRsvpId} />
            </div>
          </div>
          <div className="shrink-0">
            <ProfileSettings
              username={user.name}
              networkOpen={user.networkOpen}
              crushOpen={user.crushOpen}
              linkedin={user.linkedin}
            />
          </div>
        </div>

        {/* the record — one season at a time, newest first. the switcher
            re-scopes the passport + rolls together. until the first hang
            there is no record: one card, one move. */}
        <div className="mt-8 flex flex-1 flex-col lg:mt-10">
            {stamped.length === 0 ? (
              <section className="border-2 border-ink bg-paper/80 p-5 lg:max-w-md">
                <SectionLabel>your next move</SectionLabel>
                <div className="mt-3">
                  <EmptyPrompt hint="everything here — the passport, the seasons, your cast — starts with one hang." />
                </div>
                <Link
                  href="/discover"
                  className="cta-underline mx-auto mt-3 block w-fit font-mono text-xs text-smoke"
                >
                  or see what&apos;s on
                </Link>
              </section>
            ) : (
              <SeasonRecord
                stamps={stamps}
                frames={rollFrames}
                rollNames={rollNames}
                castBySeason={castBySeason}
                upcomingBySeason={upcomingBySeason}
              />
            )}
        </div>
      </header>
    </main>
  );
}
