import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getEventBySlug } from "@/lib/services";
import { getUserId } from "@/lib/session";
import { packFor } from "@/lib/stylepacks";
import Poster from "@/components/Poster";
import EventLive from "@/components/EventLive";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) return { title: "offline" };
  const inCount = event.rsvps.filter((r) => r.status === "in").length;
  return {
    title: `${event.title} — offline`,
    description: `${Math.max(0, event.capacity - inCount)} of ${event.capacity} spots left. rsvp = one tap. one shot at the door.`,
  };
}

/** The event page: instant, full-bleed, no signup wall.
 *  The poster is the page is the invite. */
export default async function EventPage({ params }: Props) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();

  const viewerId = await getUserId();
  const pack = packFor(event.stylePack);
  const inCount = event.rsvps.filter((r) => r.status === "in").length;

  return (
    <main
      className="min-h-dvh"
      style={{ background: pack.paper }}
    >
      <div className="mx-auto flex w-full max-w-xl flex-col gap-8 px-5 py-6">
        <Poster
          title={event.title}
          startsAt={event.startsAt}
          stylePack={event.stylePack}
          vibe={event.vibe}
          finePrint={event.finePrint}
          spotsLeft={Math.max(0, event.capacity - inCount)}
          capacity={event.capacity}
        />

        <p className="font-mono text-xs tracking-widest text-smoke">
          hosted by {event.host.name}
          {event.byob ? " · byob" : ""} · address unlocks when you&apos;re in
        </p>

        <EventLive slug={slug} joined={!!viewerId} />
      </div>
    </main>
  );
}
