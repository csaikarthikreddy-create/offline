import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getEventBySlug, revealFor, TAPS_WINDOW_MS } from "@/lib/services";
import { getUserId } from "@/lib/session";
import RevealAlbum from "@/components/RevealAlbum";

export const dynamic = "force-dynamic";

export default async function RevealPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();

  const viewerId = await getUserId();
  if (!viewerId) redirect(`/e/${slug}`);

  if (!event.revealedAt) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-4 px-5 py-10">
        <h1 className="text-4xl font-extrabold tracking-tight">still developing</h1>
        <p className="font-quote italic text-smoke">
          the shots surface the morning after. sleep on it.
        </p>
        <Link href={`/e/${slug}`} className="cta-underline w-fit font-mono text-sm">
          back to the page →
        </Link>
      </main>
    );
  }

  let data: Awaited<ReturnType<typeof revealFor>>;
  try {
    data = await revealFor(slug, viewerId);
  } catch {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-4 px-5 py-10">
        <h1 className="text-4xl font-extrabold tracking-tight">
          you had to be there
        </h1>
        <p className="font-quote italic text-smoke">
          the album is for people who got stamped at the door. rsvp wasn&apos;t
          enough.
        </p>
        <Link href={`/e/${slug}`} className="cta-underline w-fit font-mono text-sm">
          back to the page →
        </Link>
      </main>
    );
  }
  const viewer = await db.user.findUnique({ where: { id: viewerId } });

  // viewer's existing taps, so buttons render already-pressed
  const taps = await db.tap.findMany({
    where: { eventId: event.id, fromId: viewerId },
  });
  const myTapped: Record<string, string[]> = {};
  for (const t of taps) (myTapped[t.toId] ??= []).push(t.kind);

  const tapsOpen = Date.now() < +event.revealedAt + TAPS_WINDOW_MS;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-6 px-5 py-10">
      <header>
        <h1 className="text-4xl font-extrabold tracking-tight">the reveal</h1>
        <p className="mt-1 font-quote italic text-smoke">
          {event.title} <span className="text-ink">✶</span> as the room remembers
          it.
        </p>
        {!viewer?.networkOpen && (
          <p className="mt-2 font-mono text-xs text-smoke">
            want to network tap? open it in{" "}
            <Link href="/me" className="cta-underline">
              settings
            </Link>{" "}
            (+ your linkedin).
          </p>
        )}
      </header>

      <RevealAlbum
        slug={slug}
        viewerId={viewerId}
        shots={data.shots.map((s) => ({
          userId: s.userId,
          name: s.name,
          guestNumber: s.guestNumber,
          shotData: s.shotData,
        }))}
        initialMatches={data.matches}
        myTapped={myTapped}
        tapsClose={data.tapsClose.toISOString()}
        tapsOpen={tapsOpen}
        networkOpen={!!viewer?.networkOpen && !!viewer.linkedin}
      />

      <Link href={`/e/${slug}`} className="cta-underline w-fit font-mono text-sm">
        back to the page →
      </Link>
    </main>
  );
}
