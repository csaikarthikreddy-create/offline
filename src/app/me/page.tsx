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
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-6 px-5 py-8">
      <header className="relative">
        <div className="absolute right-0 top-0 z-10">
          <ProfileSettings
            networkOpen={user.networkOpen}
            linkedin={user.linkedin}
          />
        </div>
        <p className="font-mono text-[10px] tracking-[0.3em] text-smoke">
          <span className="text-flash">✶</span> offline{" "}
          <span className="text-flash">✶</span> member since{" "}
          {fmtMonth(user.createdAt)}
        </p>
        <div className="mt-3 flex flex-col gap-5">
          <div className="relative max-w-full pr-11">
            <div className="relative w-fit max-w-full">
              <span
                aria-hidden
                className="echo absolute inset-0 select-none text-5xl font-extrabold lowercase leading-[0.92] tracking-tighter sm:text-6xl"
                style={{
                  fontFamily: "var(--font-display)",
                  fontWeight: 800,
                  transform: "translate(4px, 3px)",
                }}
              >
                @{user.name}
              </span>
              <h1
                className="relative break-words text-5xl font-extrabold lowercase leading-[0.92] tracking-tighter text-ink sm:text-6xl"
                style={{ fontFamily: "var(--font-display)", fontWeight: 800 }}
              >
                @{user.name}
              </h1>
            </div>
            {!face && (
              <p className="mt-2 font-quote text-sm italic text-smoke">
                your doodle until you take a one shot.
              </p>
            )}
          </div>

          <div className="flex items-start gap-4">
            {face ? (
              <Polaroid
                src={`/api/avatar/${user.id}`}
                caption={face.eventTitle}
                date={face.shotAt}
                size="lg"
                alt={`@${user.name}`}
              />
            ) : (
              <div className="stamp flex h-36 w-28 shrink-0 items-center justify-center bg-paper p-3">
                <FaceStamp
                  guestNumber={faceSeed(user.id)}
                  soft={false}
                  checkedIn={false}
                  label={`@${user.name}`}
                  size={72}
                />
              </div>
            )}
            <div className="flex min-w-0 flex-1 flex-col gap-2 pt-1">
              <ProfileNavLink
                href="/me/roll"
                label="film roll"
                count={shots.length}
                compact
              />
              <ProfileNavLink
                href="/me/nights"
                label="nights"
                count={events.length}
                compact
                sub={`${hosted} hosted`}
              />
              <ProfileNavLink
                href="/me/people"
                label="people"
                count={connections.length}
                compact
              />
            </div>
          </div>
        </div>
        <FacePicker shots={shots} currentRsvpId={avatarRsvpId} />
      </header>

      <footer className="mt-auto pt-4">
        <SignOutButton className="w-fit border-2 border-hairline px-4 py-2 font-mono text-xs tracking-wide text-smoke transition-colors hover:border-flash hover:text-ink" />
      </footer>
    </main>
  );
}
