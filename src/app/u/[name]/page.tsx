import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/session";
import { publicProfile, memberNumberFor } from "@/lib/services";
import { faceSeed } from "@/lib/faces";
import { fmtDate, fmtMonth } from "@/lib/dates";
import { stampsFor, seasonOf } from "@/lib/stamps";
import BackLink from "@/components/BackLink";
import Polaroid from "@/components/Polaroid";
import FaceStamp from "@/components/FaceStamp";
import Passport from "@/components/Passport";
import SectionLabel from "@/components/SectionLabel";

export const dynamic = "force-dynamic";

const fmtNight = fmtDate;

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
  const nightSeasons: { key: string; nights: typeof nights }[] = [];
  for (const n of nights) {
    const key = seasonOf(new Date(n.startsAt));
    let g = nightSeasons.find((x) => x.key === key);
    if (!g) {
      g = { key, nights: [] };
      nightSeasons.push(g);
    }
    g.nights.push(n);
  }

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

        {/* right column on laptop: the shared record — same language as
            your own profile: the passport, then hangs in seasons, then cast */}
        <div className="flex min-w-0 flex-col gap-7 sm:gap-12">
        {stamps.length > 0 && (
          <section>
            <SectionLabel>the passport</SectionLabel>
            <Passport stamps={stamps} />
          </section>
        )}

        <section>
          <SectionLabel>hangs</SectionLabel>
          {nights.length === 0 ? (
            <p className="font-quote italic text-smoke">no hangs yet.</p>
          ) : (
            <div className="flex flex-col gap-6">
              {nightSeasons.map(({ key, nights: seasonNights }) => (
                <div key={key}>
                  <SectionLabel
                    mark={false}
                    className="mb-2"
                    note={`${seasonNights.length} ${seasonNights.length === 1 ? "ep" : "eps"}`}
                  >
                    {key}
                  </SectionLabel>
                  <ul className="flex flex-col gap-2">
                    {seasonNights.map((n, i) => (
                      <li key={n.slug}>
                        <Link
                          href={`/e/${n.slug}`}
                          className="flex items-baseline justify-between gap-3 border-2 border-ink bg-paper px-3 py-2.5 transition-colors hover:border-pink"
                        >
                          <span className="min-w-0">
                            <span className="block truncate font-bold lowercase">
                              <span className="tnum mr-1.5 font-mono text-[10px] text-smoke">
                                ep {pad(seasonNights.length - i).slice(1)}
                              </span>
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
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <SectionLabel>the cast</SectionLabel>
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
                    className="flex items-baseline justify-between gap-3 border-2 border-ink bg-paper px-3 py-2.5 transition-colors hover:border-pink"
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
