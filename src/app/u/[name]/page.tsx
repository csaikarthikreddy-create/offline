import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/session";
import { publicProfile, memberNumberFor } from "@/lib/services";
import { faceSeed } from "@/lib/faces";
import { fmtMonth } from "@/lib/dates";
import { stampsFor } from "@/lib/stamps";
import BackLink from "@/components/BackLink";
import Polaroid from "@/components/Polaroid";
import FaceStamp from "@/components/FaceStamp";
import PublicRecord from "@/components/PublicRecord";

export const dynamic = "force-dynamic";

export default async function UserProfilePage({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  const viewer = await getUser();
  if (!viewer) redirect("/");

  const { name } = await params;
  const profile = await publicProfile(name, viewer.id);
  if (!profile) notFound();
  if (profile.self) redirect("/me");

  const { user, nights, face, stats, isConnected, connectionKind } = profile;
  const showPhone =
    user.showPhone || (isConnected && connectionKind !== "network");
  const showLinkedin =
    isConnected && connectionKind === "network" && !!user.linkedin;
  const memberNo = await memberNumberFor(user.id);

  // the shared record, in the same language as your own profile: a passport
  // of the stamps their visible past nights earned, and hangs in seasons.
  const pastNights = nights.filter((n) => +n.startsAt < Date.now());
  const stamps = stampsFor(
    pastNights.map((n) => ({
      eventId: n.slug,
      title: n.title,
      startsAt: n.startsAt,
      guestNumber: n.guestNumber,
      isHost: n.hosting,
    })),
    memberNo,
  );

  return (
    <main className="mx-auto flex flex-1 w-full max-w-xl flex-col px-5 py-10 sm:py-12 lg:max-w-6xl lg:px-10">
      <BackLink />

      <div className="mt-2 flex flex-col gap-7 sm:gap-12 lg:grid lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start lg:gap-x-16">
        {/* left column — mirrors your own profile header: polaroid + name
            with the pink misprint echo + a clean member line */}
        <div className="flex flex-col gap-5 lg:sticky lg:top-24">
          <div className="flex items-center gap-4 sm:gap-6">
            {face ? (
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
              </p>
              {isConnected && (
                <p className="mt-2 w-fit border-2 border-pink bg-pink/10 px-1.5 py-0.5 font-mono text-[10px] tracking-widest text-pink">
                  ♥ you&apos;re connected
                </p>
              )}
            </div>
          </div>

          {/* the record at a glance + contact, one tidy strip */}
          <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] tracking-[0.16em] text-smoke">
            <span className="whitespace-nowrap bg-butter px-1.5 py-0.5 text-ink">
              {stats.nights} {stats.nights === 1 ? "hang" : "hangs"}
            </span>
            <span className="whitespace-nowrap bg-butter px-1.5 py-0.5 text-ink">
              {stats.shots} {stats.shots === 1 ? "shot" : "shots"}
            </span>
            <span className="whitespace-nowrap bg-butter px-1.5 py-0.5 text-ink">
              {stats.people} {stats.people === 1 ? "person" : "people"}
            </span>
            {stats.hosted > 0 && (
              <span className="whitespace-nowrap">
                <span className="tnum text-ink">{stats.hosted}</span> hosted
              </span>
            )}
            {showPhone && (
              <a
                href={`sms:${user.phone?.startsWith("+") ? user.phone : `+${user.phone}`}`}
                className="cta-underline tnum whitespace-nowrap text-ink"
              >
                text them →
              </a>
            )}
            {showLinkedin && (
              <a
                href={user.linkedin!}
                target="_blank"
                rel="noreferrer"
                className="cta-underline text-ink"
              >
                linkedin →
              </a>
            )}
          </div>
        </div>

        {/* right column: their record, read-only — the season switcher over
            their passport. no hangs list, no cast: someone's own log and
            social graph stay theirs. the passport is the shareable flex. */}
        <div className="flex min-w-0 flex-col gap-7 sm:gap-12">
          <PublicRecord stamps={stamps} nights={nights} />
        </div>
      </div>
    </main>
  );
}
