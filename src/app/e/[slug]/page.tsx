import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getEventBySlug } from "@/lib/services";
import { getUserId } from "@/lib/session";
import { paletteFor, parseDesignSpec } from "@/lib/design-spec";
import Poster from "@/components/Poster";
import SharePoster from "@/components/SharePoster";
import PalettePicker from "@/components/PalettePicker";
import EventLive from "@/components/EventLive";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) return { title: "offline" };
  const inCount = event.rsvps.filter(
    (r) => r.status === "in" && r.userId !== event.hostId,
  ).length;
  const description = `${Math.max(0, event.capacity - inCount)} of ${event.capacity} spots left. rsvp = one tap. one shot at the door.`;
  return {
    title: `${event.title} · offline`,
    description,
    openGraph: {
      title: `${event.title} · offline`,
      description,
      type: "website",
    },
  };
}

/** The event page: instant, full-bleed, no signup wall.
 *  The poster is the page is the invite. */
export default async function EventPage({ params }: Props) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();

  const viewerId = await getUserId();
  const isHost = viewerId === event.hostId;
  const inCount = event.rsvps.filter(
    (r) => r.status === "in" && r.userId !== event.hostId,
  ).length;
  const spec = parseDesignSpec(event.designSpec);
  const palette = paletteFor(spec);

  return (
    <main className="flex-1">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-8 px-5 py-6">
        <SharePoster slug={slug} title={event.title}>
          <div className="mx-auto w-full max-w-sm">
            <Poster
              title={event.title}
              startsAt={event.startsAt}
              stylePack={event.stylePack}
              vibe={event.vibe}
              address={event.address ?? undefined}
              byob={event.byob}
              spotsLeft={Math.max(0, event.capacity - inCount)}
              capacity={event.capacity}
              palette={palette ?? undefined}
              layoutHint={spec?.layout}
            />
          </div>
        </SharePoster>

        {isHost && (
          <PalettePicker slug={slug} current={spec?.paletteId ?? null} />
        )}

        {!isHost && (
          <p className="font-mono text-xs tracking-widest text-smoke">
            <span className="text-ink">✶</span> hosted by {event.host.name}
            {event.byob ? (
              <>
                {" "}
                <span className="text-ink">✶</span> byob
              </>
            ) : null}
          </p>
        )}

        <EventLive slug={slug} joined={!!viewerId} />
      </div>
    </main>
  );
}
