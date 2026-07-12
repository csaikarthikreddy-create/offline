import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getEventBySlug } from "@/lib/services";
import { getUserId } from "@/lib/session";
import { paletteFor, parseDesignSpec } from "@/lib/design-spec";
import PosterPanel from "@/components/PosterPanel";
import EventTint from "@/components/EventTint";
import EventEdit from "@/components/EventEdit";
import EventLive from "@/components/EventLive";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) return { title: "OFFLINE" };
  const inCount = event.rsvps.filter(
    (r) => r.status === "in" && r.userId !== event.hostId,
  ).length;
  const description = `${Math.max(0, event.capacity - inCount)} of ${event.capacity} spots left. rsvp = one tap. one shot at the door.`;
  return {
    title: "OFFLINE",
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
      {palette && <EventTint accent={palette.accent} accentB={palette.accentB} />}
      <div className="mx-auto flex w-full max-w-xl flex-col gap-8 px-5 py-6">
        <PosterPanel
          slug={slug}
          isHost={isHost}
          poster={{
            title: event.title,
            startsAt: event.startsAt.toISOString(),
            stylePack: event.stylePack,
            vibe: event.vibe,
            address: event.address ?? undefined,
            byob: event.byob,
            spotsLeft: Math.max(0, event.capacity - inCount),
            capacity: event.capacity,
          }}
          spec={{
            palette,
            layout: spec?.layout,
            titleFont: spec?.titleFont,
            textEffect: spec?.textEffect,
            paperTint: spec?.paperTint,
            flair: spec?.flair,
          }}
        />

        {isHost && (
          <EventEdit
            slug={slug}
            canceled={!!event.canceledAt}
            current={{
              title: event.title,
              address: event.address,
              capacity: event.capacity,
              startsAt: event.startsAt.toISOString(),
            }}
          />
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
