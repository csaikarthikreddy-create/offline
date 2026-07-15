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
  liveNow,
  memberNumberFor,
} from "@/lib/services";
import { faceSeed } from "@/lib/faces";
import { personalInk } from "@/lib/design-spec";
import ProfileSettings from "@/components/ProfileSettings";
import SignOutButton from "@/components/SignOutButton";
import Polaroid from "@/components/Polaroid";
import FaceStamp from "@/components/FaceStamp";
import FacePicker from "@/components/FacePicker";
import ProfileNavLink from "@/components/ProfileNavLink";
import LiveNowStrip from "@/components/LiveNowStrip";
import Passport from "@/components/Passport";
import FilmRolls, { type Frame } from "@/components/FilmRolls";
import { stampsFor } from "@/lib/stamps";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const fmtMonth = (d: Date) =>
  d
    .toLocaleDateString("en-US", { month: "long", year: "numeric" })
    .toLowerCase();

/** The profile — polaroid face + doors to your roll, nights, people. */
export default async function MePage() {
  let user = await getUser();
  if (!user) redirect("/");

  user = (await remintUsernameIfNeeded(user.id)) ?? user;
  await ensureAvatar(user.id);

  const [events, connections, shots, face, live, memberNo] = await Promise.all([
    myEvents(user.id),
    myConnections(user.id),
    visibleShots(user.id, user.id),
    userFace(user.id),
    liveNow(user.id),
    memberNumberFor(user.id),
  ]);
  const hosted = events.filter((e) => e.hostId === user.id).length;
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

  const fresh = await getUser();
  const avatarRsvpId = fresh?.avatarRsvpId ?? user.avatarRsvpId;

  return (
    <main className="mx-auto flex flex-1 w-full max-w-xl flex-col px-5 py-12 sm:py-16 lg:max-w-6xl lg:px-10 lg:py-14">
      <header className="flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          {/* the passport — two clean lines: who, then the record */}
          <div className="flex min-w-0 flex-1 flex-col gap-1.5 font-mono text-[10px] tracking-[0.3em] text-smoke">
            <p>
              <span className="text-flash">✶</span> offline{" "}
              <span className="text-flash">✶</span>{" "}
              <span className="tnum text-ink">
                member № {String(memberNo).padStart(4, "0")}
              </span>{" "}
              <span className="text-flash">✶</span> since{" "}
              {fmtMonth(user.createdAt)}
            </p>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
              <span className="whitespace-nowrap bg-butter px-1 text-ink">
                {events.length} {events.length === 1 ? "hang" : "hangs"}
              </span>
              <span className="whitespace-nowrap bg-butter px-1 text-ink">
                {shots.length} {shots.length === 1 ? "shot" : "shots"}
              </span>
              <span className="whitespace-nowrap bg-butter px-1 text-ink">
                {connections.length} people
              </span>
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="text-flash">✶</span> your ink
                <span
                  aria-hidden
                  className="crayon inline-block h-2.5 w-2.5 rounded-full"
                  style={{ background: personalInk(user.name) }}
                />
              </span>
            </p>
          </div>
          <div className="shrink-0">
            <ProfileSettings
              networkOpen={user.networkOpen}
              crushOpen={user.crushOpen}
              linkedin={user.linkedin}
            />
          </div>
        </div>
        {/* happening now ✶ every clock that's running for you, one strip */}
        {live.length > 0 && (
          <div className="mt-6">
            <LiveNowStrip items={live} />
          </div>
        )}
        <div className="mt-8 flex flex-1 flex-col lg:mt-12 lg:grid lg:grid-cols-[minmax(0,30rem)_minmax(0,1fr)] lg:items-start lg:gap-x-16">
          {/* left column on laptop: who you are + the doors */}
          <div className="flex flex-col lg:sticky lg:top-24">
            <div className="flex flex-col justify-center gap-6 sm:gap-16">
          <div className="relative max-w-full pr-11">
            <div className="relative w-fit max-w-full">
              <span
                aria-hidden
                className="echo crayon absolute inset-0 select-none text-4xl font-extrabold lowercase leading-[0.92] tracking-tighter sm:text-7xl"
                style={{
                  fontFamily: "var(--font-display)",
                  fontWeight: 800,
                  transform: "translate(4px, 3px)",
                  WebkitTextStroke: `1.5px ${personalInk(user.name)}`,
                }}
              >
                @{user.name}
              </span>
              <h1
                className="relative break-words text-4xl font-extrabold lowercase leading-[0.92] tracking-tighter text-ink sm:text-7xl"
                style={{ fontFamily: "var(--font-display)", fontWeight: 800 }}
              >
                @{user.name}
              </h1>
            </div>
            {!face && (
              <p className="mt-3 font-quote text-base italic text-smoke">
                your doodle until you take a one shot.
              </p>
            )}
          </div>

          <div className="flex items-stretch gap-5 sm:min-h-[17.5rem] sm:gap-10">
            {face ? (
              <>
                {/* ?v busts the browser cache the instant a new face is
                    pinned — same route, new URL, no stale polaroid */}
                <div className="sm:hidden">
                  <Polaroid
                    src={`/api/avatar/${user.id}?v=${face.rsvpId}`}
                    caption={face.eventTitle}
                    date={face.shotAt}
                    size="md"
                    alt={`@${user.name}`}
                  />
                </div>
                <div className="hidden sm:block">
                  <Polaroid
                    src={`/api/avatar/${user.id}?v=${face.rsvpId}`}
                    caption={face.eventTitle}
                    date={face.shotAt}
                    size="lg"
                    alt={`@${user.name}`}
                  />
                </div>
              </>
            ) : (
              <div className="stamp flex h-44 w-36 shrink-0 items-center justify-center bg-paper p-3">
                <FaceStamp
                  guestNumber={faceSeed(user.id)}
                  soft={false}
                  checkedIn={false}
                  label={`@${user.name}`}
                  size={88}
                />
              </div>
            )}
            <div className="flex min-w-0 flex-1 flex-col justify-center gap-2.5 py-0.5 lg:hidden">
              <ProfileNavLink compact href="/me/roll" label="film roll" count={shots.length} />
              <ProfileNavLink compact href="/me/nights" label="hangs" count={events.length} sub={`${hosted} hosted`} />
              <ProfileNavLink compact href="/me/people" label="people" count={connections.length} />
            </div>
            <div className="hidden min-w-0 flex-1 flex-col justify-between gap-4 py-0.5 lg:flex">
              <ProfileNavLink
                href="/me/roll"
                label="film roll"
                count={shots.length}
              />
              <ProfileNavLink
                href="/me/nights"
                label="hangs"
                count={events.length}
                sub={`${hosted} hosted`}
              />
              <ProfileNavLink
                href="/me/people"
                label="people"
                count={connections.length}
              />
            </div>
          </div>
            </div>
            <div className="mt-6 sm:mt-12">
              <FacePicker shots={shots} currentRsvpId={avatarRsvpId} />
            </div>
          </div>

          {/* right column on laptop: the record — the passport + the rolls.
              until the first hang there is no record: one card, one move. */}
          <div className="flex min-w-0 flex-col gap-8">
            {stamped.length === 0 ? (
              <section className="mt-10 border-2 border-ink bg-paper/80 p-5 sm:mt-12 lg:mt-0">
                <p className="font-mono text-[10px] tracking-[0.3em] text-smoke">
                  <span className="crayon crayon-wiggle inline-block bg-butter px-1 text-ink">
                    ✶
                  </span>{" "}
                  your next move
                </p>
                <p className="mt-2 font-quote italic text-smoke">
                  everything here — the passport, the rolls, your people —
                  starts with one hang.
                </p>
                <div className="mt-4 flex flex-col gap-2.5">
                  <Link
                    href="/"
                    className="block border-2 border-ink bg-ink px-4 py-3 text-center font-mono text-sm text-paper transition-colors hover:border-pink hover:bg-pink hover:text-night"
                  >
                    text the agent one sentence →
                  </Link>
                  <Link
                    href="/discover"
                    className="cta-underline mx-auto w-fit font-mono text-xs text-smoke"
                  >
                    or see what&apos;s on
                  </Link>
                </div>
              </section>
            ) : (
              <>
                <section className="mt-10 sm:mt-12 lg:mt-0">
                  <p className="mb-3 font-mono text-[10px] tracking-[0.3em] text-smoke">
                    <span className="crayon crayon-wiggle inline-block bg-butter px-1 text-ink">
                      ✶
                    </span>{" "}
                    the passport ✶ what made each night that night
                  </p>
                  <Passport stamps={stamps} />
                </section>

                {rollFrames.length > 0 && (
                  <section>
                    <p className="mb-3 font-mono text-[10px] tracking-[0.3em] text-smoke">
                      <span className="crayon crayon-wiggle inline-block bg-butter px-1 text-ink">
                        ✶
                      </span>{" "}
                      the rolls ✶ 12 hangs to a roll, seasons of your life
                    </p>
                    <FilmRolls frames={rollFrames} rollNames={rollNames} />
                  </section>
                )}
              </>
            )}
          </div>
        </div>
      </header>

      <footer className="mt-auto pt-12 sm:pt-16">
        <SignOutButton className="w-fit border-2 border-ink/40 px-4 py-2 font-mono text-xs tracking-wide text-smoke transition-colors hover:border-flash hover:text-ink" />
      </footer>
    </main>
  );
}
