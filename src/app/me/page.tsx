import { redirect } from "next/navigation";
import { getUser } from "@/lib/session";
import {
  myEvents,
  myConnections,
  visibleShots,
  userFace,
  ensureAvatar,
  remintUsernameIfNeeded,
  liveNow,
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
import Link from "next/link";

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

  const [events, connections, shots, face, live] = await Promise.all([
    myEvents(user.id),
    myConnections(user.id),
    visibleShots(user.id, user.id),
    userFace(user.id),
    liveNow(user.id),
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
  const tilt = (seed: string) => {
    let h = 0;
    for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
    return (Math.abs(h) % 17) - 8;
  };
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
              <span className="text-flash">✶</span> member since{" "}
              {fmtMonth(user.createdAt)}
            </p>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
              <span className="whitespace-nowrap bg-butter px-1 text-ink">
                {events.length} {events.length === 1 ? "night" : "nights"}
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
            <div className="flex flex-col justify-center gap-12 sm:gap-16">
          <div className="relative max-w-full pr-11">
            <div className="relative w-fit max-w-full">
              <span
                aria-hidden
                className="echo crayon absolute inset-0 select-none text-6xl font-extrabold lowercase leading-[0.92] tracking-tighter sm:text-7xl"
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
                className="relative break-words text-6xl font-extrabold lowercase leading-[0.92] tracking-tighter text-ink sm:text-7xl"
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

          <div className="flex min-h-[17.5rem] items-stretch gap-8 sm:gap-10">
            {face ? (
              <Polaroid
                src={`/api/avatar/${user.id}`}
                caption={face.eventTitle}
                date={face.shotAt}
                size="lg"
                alt={`@${user.name}`}
              />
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
            <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 py-0.5">
              <ProfileNavLink
                href="/me/roll"
                label="film roll"
                count={shots.length}
              />
              <ProfileNavLink
                href="/me/nights"
                label="nights"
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
            <div className="mt-10 sm:mt-12">
              <FacePicker shots={shots} currentRsvpId={avatarRsvpId} />
            </div>
          </div>

          {/* right column on laptop: the record — stamps + film */}
          <div className="flex min-w-0 flex-col">
        {stamped.length > 0 && (
          <section className="mt-10 sm:mt-12 lg:mt-0">
            <p className="mb-3 font-mono text-[10px] tracking-[0.3em] text-smoke">
              <span className="crayon crayon-wiggle inline-block bg-butter px-1 text-ink">✶</span>{" "}
              the stamp wall ✶ proof you showed up
            </p>
            <div className="flex flex-wrap gap-3">
              {stamped.slice(0, 12).map((e) => {
                const ink = personalInk(e.slug);
                return (
                  <Link
                    href={`/e/${e.slug}/reveal`}
                    key={e.id}
                    className="crayon flex h-24 w-24 flex-col items-center justify-center rounded-full border-[3px] border-dashed bg-paper/60 px-2 text-center transition-transform hover:-translate-y-1 hover:scale-105"
                    style={{
                      borderColor: ink,
                      color: ink,
                      transform: `rotate(${tilt(e.slug)}deg)`,
                    }}
                    title={`${e.title} ✶ open the reveal`}
                  >
                    <span className="font-mono text-[7px] font-bold tracking-[0.3em]">
                      ✶ offline
                    </span>
                    <span
                      className="mt-0.5 w-full overflow-hidden font-extrabold lowercase leading-tight"
                      style={{
                        fontFamily: "var(--font-display)",
                        fontSize: 11,
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                      }}
                    >
                      {e.title}
                    </span>
                    <span className="mt-0.5 font-mono text-[8px] tracking-widest opacity-80">
                      {e.startsAt
                        .toLocaleDateString("en-US", { month: "short", day: "numeric" })
                        .toLowerCase()}
                    </span>
                  </Link>
                );
              })}
              {stamped.length > 12 && (
                <Link
                  href="/me/nights"
                  className="flex h-24 w-24 flex-col items-center justify-center rounded-full border-[3px] border-dashed border-ink/40 bg-paper/60 text-center font-mono text-[10px] tracking-widest text-smoke transition-colors hover:border-ink hover:text-ink"
                >
                  +{stamped.length - 12}
                  <span className="mt-0.5">more →</span>
                </Link>
              )}
            </div>
          </section>
        )}

            {stamped.length === 0 && (
              <p className="hidden font-quote italic text-smoke lg:block">
                nothing on the wall yet ✶ walk into a night and it starts
                filling itself.
              </p>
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
