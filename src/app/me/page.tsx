import { redirect } from "next/navigation";
import { getUser } from "@/lib/session";
import {
  myEvents,
  myConnections,
  visibleShots,
  userFace,
  ensureAvatar,
  remintUsernameIfNeeded,
} from "@/lib/services";
import { faceSeed } from "@/lib/faces";
import ProfileSettings from "@/components/ProfileSettings";
import SignOutButton from "@/components/SignOutButton";
import Polaroid from "@/components/Polaroid";
import FaceStamp from "@/components/FaceStamp";
import FacePicker from "@/components/FacePicker";
import ProfileNavLink from "@/components/ProfileNavLink";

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

  const [events, connections, shots, face] = await Promise.all([
    myEvents(user.id),
    myConnections(user.id),
    visibleShots(user.id, user.id),
    userFace(user.id),
  ]);
  const hosted = events.filter((e) => e.hostId === user.id).length;
  const fresh = await getUser();
  const avatarRsvpId = fresh?.avatarRsvpId ?? user.avatarRsvpId;

  return (
    <main className="mx-auto flex flex-1 w-full max-w-xl flex-col px-5 py-12 sm:py-16">
      <header className="flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          {/* the passport line — a record of showing up, not a bio */}
          <p className="min-w-0 flex-1 font-mono text-[10px] tracking-[0.3em] text-smoke">
            <span className="text-flash">✶</span> offline{" "}
            <span className="text-flash">✶</span> member since{" "}
            {fmtMonth(user.createdAt)}{" "}
            <span className="text-flash">✶</span>{" "}
            <span className="bg-butter px-1 text-ink">
              {events.length} {events.length === 1 ? "night" : "nights"}
            </span>{" "}
            <span className="bg-butter px-1 text-ink">
              {shots.length} {shots.length === 1 ? "shot" : "shots"}
            </span>{" "}
            <span className="bg-butter px-1 text-ink">
              {connections.length} people
            </span>
          </p>
          <div className="shrink-0">
            <ProfileSettings
              networkOpen={user.networkOpen}
              linkedin={user.linkedin}
            />
          </div>
        </div>
        <div className="mt-8 flex flex-1 flex-col justify-center gap-12 sm:gap-16">
          <div className="relative max-w-full pr-11">
            <div className="relative w-fit max-w-full">
              <span
                aria-hidden
                className="echo absolute inset-0 select-none text-6xl font-extrabold lowercase leading-[0.92] tracking-tighter sm:text-7xl"
                style={{
                  fontFamily: "var(--font-display)",
                  fontWeight: 800,
                  transform: "translate(4px, 3px)",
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
      </header>

      <footer className="mt-auto pt-12 sm:pt-16">
        <SignOutButton className="w-fit border-2 border-ink/40 px-4 py-2 font-mono text-xs tracking-wide text-smoke transition-colors hover:border-flash hover:text-ink" />
      </footer>
    </main>
  );
}
