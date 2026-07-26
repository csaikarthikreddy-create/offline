import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fmtDate, fmtTime } from "@/lib/dates";
import {
  getEventBySlug,
  hasEventAccess,
  inviteUsable,
  redeemInvite,
} from "@/lib/services";
import { getUserId } from "@/lib/session";
import { mediaUrl } from "@/lib/storage";
import { paletteFor, parseDesignSpec } from "@/lib/design-spec";
import PosterPanel from "@/components/PosterPanel";
import EventTint from "@/components/EventTint";
import EventEdit from "@/components/EventEdit";
import EventLive from "@/components/EventLive";
import InviteManager from "@/components/InviteManager";
import PrivateGate from "@/components/PrivateGate";
import SectionLabel from "@/components/SectionLabel";
import VoiceNote from "@/components/VoiceNote";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ k?: string; i?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) return { title: "OFFLINE" };
  // private events leak nothing to link unfurlers; unlisted stay out of search
  const robots =
    event.visibility === "open" ? undefined : { index: false, follow: false };
  if (event.visibility === "private")
    return {
      title: "OFFLINE",
      description: "it's private. ask your host for the invite link.",
      robots,
      openGraph: { title: "a private one · offline", type: "website" },
    };
  const inCount = event.rsvps.filter(
    (r) => r.status === "in" && r.userId !== event.hostId,
  ).length;
  const description = `${Math.max(0, event.capacity - inCount)} of ${event.capacity} spots left. rsvp = one tap. one shot at the door.`;
  return {
    title: "OFFLINE",
    description,
    robots,
    openGraph: {
      title: `${event.title} · offline`,
      description,
      type: "website",
    },
  };
}

/** How open the night is, at a glance — a chip in the header. private is
 *  loud (filled ink), unlisted is quiet, public wears an open outline. */
function PrivacyChip({ visibility }: { visibility: string }) {
  if (visibility === "private")
    return (
      <span className="border-2 border-ink bg-ink px-1.5 py-0.5 text-paper">
        ⌗ private
      </span>
    );
  if (visibility === "unlisted")
    return (
      <span className="border-2 border-ink bg-butter px-1.5 py-0.5 text-ink">
        ⌗ unlisted
      </span>
    );
  return (
    <span className="border-2 border-ink/40 px-1.5 py-0.5 text-smoke">
      ✶ open to all
    </span>
  );
}

/** The event page: instant, full-bleed, no signup wall — except private
 *  nights, which require a face: key or invite in hand, you still sign in
 *  at the door. The poster is the page is the invite. */
export default async function EventPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const [event, { k, i }] = await Promise.all([
    getEventBySlug(slug),
    searchParams,
  ]);
  if (!event) notFound();

  const viewerId = await getUserId();
  let access = await hasEventAccess(event, viewerId, k);
  // a personal invite (?i=) binds to the first signed-in account it admits
  if (!access && viewerId && i) access = await redeemInvite(event.id, i, viewerId);
  if (!access) {
    // signed out but holding a live key/invite? the door takes a name.
    const canSignIn =
      !viewerId &&
      ((!!k && k === event.inviteKey) || (await inviteUsable(event.id, i)));
    return <PrivateGate canSignIn={canSignIn} />;
  }

  const isHost = viewerId === event.hostId;
  // private nights travel WITH their key — every share link carries it
  const inviteKey = event.visibility === "private" ? event.inviteKey : null;
  const inCount = event.rsvps.filter(
    (r) => r.status === "in" && r.userId !== event.hostId,
  ).length;
  const spec = parseDesignSpec(event.designSpec);
  const palette = paletteFor(spec);

  return (
    <main className="flex-1">
      {palette && <EventTint accent={palette.accent} accentB={palette.accentB} />}
      {/* phone: one column. laptop: the poster hangs on the left like a
          framed print, the live half (rsvp, crowd, chat) scrolls beside it */}
      <div className="mx-auto w-full max-w-xl px-5 py-6 lg:max-w-6xl lg:px-10 lg:py-10">
        {/* cells stretch to the same height so the two halves stay in
            symmetry — the poster hangs sticky inside its cell, and the
            group chat flexes to fill whatever the taller side sets */}
        <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)] lg:gap-14">
          <div className="min-w-0">
          <div className="lg:sticky lg:top-20">
        <PosterPanel
          slug={slug}
          isHost={isHost}
          customPoster={!!event.customPosterRef}
          collagePhotos={(JSON.parse(event.collagePhotos ?? "[]") as string[]).map(mediaUrl)}
          addressOnPoster={event.addressOnPoster}
          inviteKey={inviteKey}
          editSlot={
            isHost ? (
              <EventEdit
                slug={slug}
                canceled={!!event.canceledAt}
                current={{
                  title: event.title,
                  address: event.address,
                  capacity: event.capacity,
                  startsAt: event.startsAt.toISOString(),
                  about: event.about,
                  visibility: event.visibility,
                }}
              />
            ) : undefined
          }
          poster={{
            title: event.title,
            startsAt: event.startsAt.toISOString(),
            stylePack: event.stylePack,
            vibe: event.vibe,
            // default: the flyer never prints the address — it lives on the
            // ticket, which unlocks on a yes. hosts of public venues can
            // opt in via the fine-tune switch.
            address: event.addressOnPoster ? event.address ?? undefined : undefined,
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
            posterMode: spec?.posterMode,
            bgImage: event.posterBgRef ? mediaUrl(event.posterBgRef) : undefined,
          }}
        />

        {/* the host's voice, right under the poster — guests tap to hear it */}
        <div className="mt-4">
          <VoiceNote
            slug={slug}
            isHost={isHost}
            hasVoice={!!event.voiceNoteRef}
            hostName={event.host.name}
          />
        </div>

          </div>
          </div>

          <div className="flex min-w-0 flex-col gap-5 lg:gap-8">
        {/* the header — the at-a-glance anchor: when, who, how open. the
            address stays off it (it unlocks on a yes, on the ticket). */}
        <header className="flex flex-col gap-2 border-b-2 border-ink pb-4">
          <p
            className="font-display text-2xl font-extrabold lowercase leading-none tracking-tight text-ink"
          >
            {fmtDate(event.startsAt)} · {fmtTime(event.startsAt)}
          </p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 font-mono text-[11px] uppercase tracking-[0.16em]">
            {!isHost ? (
              <span className="text-smoke">
                <span className="text-ink">✶</span> hosted by{" "}
                <Link href={`/u/${event.host.name}`} className="cta-underline text-ink">
                  @{event.host.name}
                </Link>
              </span>
            ) : (
              <span className="text-smoke">
                <span className="text-ink">✶</span> your night
              </span>
            )}
            <PrivacyChip visibility={event.visibility} />
            {event.byob && (
              <span className="border-2 border-ink px-1.5 py-0.5 text-ink">
                byob
              </span>
            )}
          </div>
        </header>

        {/* the host wrote this — they don't need it read back to them */}
        {event.about && !isHost && (
          <section className="border-2 border-ink bg-paper/70 p-4">
            <SectionLabel>from the host</SectionLabel>
            <p className="whitespace-pre-line font-quote text-base italic leading-relaxed text-ink">
              {event.about}
            </p>
          </section>
        )}

        {isHost && event.visibility === "private" && (
          <InviteManager slug={slug} inviteKey={inviteKey} />
        )}

        <EventLive slug={slug} joined={!!viewerId} inviteKey={inviteKey} />
          </div>
        </div>
      </div>
    </main>
  );
}
