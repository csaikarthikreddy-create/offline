import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/session";
import { publicProfile, memberNumberFor } from "@/lib/services";
import { faceSeed } from "@/lib/faces";
import BackLink from "@/components/BackLink";
import Polaroid from "@/components/Polaroid";
import FaceStamp from "@/components/FaceStamp";
import SectionLabel from "@/components/SectionLabel";

export const dynamic = "force-dynamic";

const fmtMonth = (d: Date) =>
  d
    .toLocaleDateString("en-US", { month: "long", year: "numeric" })
    .toLowerCase();

const fmtNight = (d: Date) =>
  d
    .toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    })
    .toLowerCase();

const pad = (n: number) => String(n).padStart(3, "0");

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

  const { user, nights, connections, face, stats, isConnected, connectionKind } =
    profile;
  const showPhone =
    user.showPhone || (isConnected && connectionKind !== "network");
  const showLinkedin =
    isConnected && connectionKind === "network" && !!user.linkedin;
  const memberNo = await memberNumberFor(user.id);

  return (
    <main className="mx-auto flex flex-1 w-full max-w-xl flex-col px-5 py-10 sm:py-12 lg:max-w-6xl lg:px-10">
      <BackLink />

      <p className="font-mono text-[10px] tracking-[0.3em] text-smoke">
        <span className="text-flash">✶</span> offline{" "}
        <span className="text-flash">✶</span>{" "}
        <span className="tnum text-ink">
          member № {String(memberNo).padStart(4, "0")}
        </span>{" "}
        <span className="text-flash">✶</span> since {fmtMonth(user.createdAt)}{" "}
        <span className="text-flash">✶</span>{" "}
        <span className="bg-butter px-1 text-ink">
          {stats.nights} {stats.nights === 1 ? "hang" : "hangs"}
        </span>{" "}
        <span className="bg-butter px-1 text-ink">
          {stats.shots} {stats.shots === 1 ? "shot" : "shots"}
        </span>{" "}
        <span className="bg-butter px-1 text-ink">
          {stats.people} {stats.people === 1 ? "person" : "people"}
        </span>
      </p>

      <div className="mt-6 flex flex-col gap-7 sm:gap-12 lg:grid lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start lg:gap-x-16">
        {/* left column on laptop: who they are */}
        <div className="flex flex-col gap-7 sm:gap-12 lg:sticky lg:top-24">
        <div>
          <h1
            className="break-words text-5xl font-extrabold lowercase leading-[0.92] tracking-tighter text-ink sm:text-6xl"
            style={{ fontFamily: "var(--font-display)" }}
          >
            @{user.name}
          </h1>
          {isConnected && (
            <p className="mt-2 font-mono text-[10px] tracking-widest text-vermilion">
              you&apos;re connected
            </p>
          )}
        </div>

        <div className="flex items-start gap-6 sm:gap-8">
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
          <div className="min-w-0 flex-1 space-y-2 pt-1 font-mono text-xs text-smoke">
            {stats.hosted > 0 && (
              <p>
                <span className="tnum text-ink">{stats.hosted}</span> hosted
              </p>
            )}
            {showPhone && (
              <p className="tnum break-all text-ink">{user.phone}</p>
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
            {!face && (
              <p className="font-quote text-sm italic">
                no one shot on the wall yet.
              </p>
            )}
          </div>
        </div>
        </div>

        {/* right column on laptop: the shared record */}
        <div className="flex min-w-0 flex-col gap-7 sm:gap-12">
        <section>
          <SectionLabel>hangs</SectionLabel>
          {nights.length === 0 ? (
            <p className="font-quote italic text-smoke">no hangs yet.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {nights.map((n) => (
                <li key={n.slug}>
                  <Link
                    href={`/e/${n.slug}`}
                    className="flex items-baseline justify-between gap-3 border-2 border-ink bg-paper px-3 py-2.5 transition-colors hover:border-flash"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-bold lowercase">
                        {n.title}
                      </span>
                      <span className="font-mono text-[10px] text-smoke">
                        {fmtNight(n.startsAt)}
                        {n.hosting
                          ? " · hosted"
                          : n.checkedIn
                            ? " · inside"
                            : n.status === "manifesting"
                              ? " · maybe"
                              : ""}
                        {n.shared && (
                          <span className="text-vermilion"> · you too</span>
                        )}
                      </span>
                    </span>
                    {n.guestNumber != null && (
                      <span className="tnum shrink-0 font-mono text-xs text-smoke">
                        № {pad(n.guestNumber)}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <SectionLabel>cast</SectionLabel>
          {connections.length === 0 ? (
            <p className="font-quote italic text-smoke">
              nobody in the cast yet.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {connections.map((c) => (
                <li key={`${c.name}-${c.eventTitle}`}>
                  <Link
                    href={`/u/${c.name}`}
                    className="flex items-baseline justify-between gap-3 border-2 border-ink bg-paper px-3 py-2.5 transition-colors hover:border-flash"
                  >
                    <span className="font-bold lowercase">@{c.name}</span>
                    <span className="shrink-0 font-mono text-[10px] text-smoke">
                      {c.kind}
                      {c.eventTitle ? ` · ${c.eventTitle}` : ""}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        </div>
      </div>
    </main>
  );
}
