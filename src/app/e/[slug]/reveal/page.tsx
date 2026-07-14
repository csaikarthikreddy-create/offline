import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { hasEventAccess, getEventBySlug, revealFor, TAPS_WINDOW_MS, formatTapsClose } from "@/lib/services";
import { getUserId } from "@/lib/session";
import { daypart } from "@/lib/daypart";
import RevealAlbum from "@/components/RevealAlbum";
import { EchoTitle } from "@/components/SectionLabel";
import EventTint from "@/components/EventTint";
import { paletteFor, parseDesignSpec } from "@/lib/design-spec";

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
  if (!(await hasEventAccess(event, viewerId))) notFound();

  if (!event.revealedAt) {
    return (
      <main className="mx-auto flex flex-1 w-full max-w-xl flex-col gap-4 px-5 py-10">
        <EchoTitle>still developing</EchoTitle>
        <p className="font-quote italic text-smoke">
          the shots surface 12 hours after the {daypart(event.startsAt)} starts
          ✶ let them cook.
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
      <main className="mx-auto flex flex-1 w-full max-w-xl flex-col gap-4 px-5 py-10">
        <EchoTitle>you had to be there</EchoTitle>
        <p className="font-quote italic text-smoke">
          the album is for people who checked in at the door. rsvp wasn&apos;t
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

  const revealPalette = paletteFor(parseDesignSpec(event.designSpec));
  const toastMsg = await db.chatMessage.findFirst({
    where: { eventId: event.id, kind: "toast" },
  });

  return (
    <main className="mx-auto flex flex-1 w-full max-w-xl flex-col gap-6 px-5 py-10 lg:max-w-6xl lg:px-10">
      {revealPalette && (
        <EventTint accent={revealPalette.accent} accentB={revealPalette.accentB} />
      )}
      <header>
        <EchoTitle>the reveal</EchoTitle>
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
          shotNote: s.shotNote,
          name: s.name,
          guestNumber: s.guestNumber,
          shotData: s.shotData,
          crushOpen: s.crushOpen,
        }))}
        initialMatches={data.matches}
        myTapped={myTapped}
        tapsClose={data.tapsClose.toISOString()}
        tapsCloseLabel={formatTapsClose(data.tapsClose)}
        tapsOpen={tapsOpen}
        networkOpen={!!viewer?.networkOpen && !!viewer.linkedin}
        crushOpen={!!viewer?.crushOpen}
        isHost={viewerId === event.hostId}
        toast={toastMsg?.body ?? null}
      />

      <Link href={`/e/${slug}`} className="cta-underline w-fit font-mono text-sm">
        back to the page →
      </Link>
    </main>
  );
}
