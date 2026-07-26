import Link from "next/link";
import { paletteFor, parseDesignSpec } from "@/lib/design-spec";
import { fmtDate, fmtTime } from "@/lib/dates";
import { eventActivity, ACTIVITY_GLYPH } from "@/lib/activity";
import Poster from "./Poster";

export type EventCardData = {
  id: string;
  slug: string;
  title: string;
  startsAt: Date;
  capacity: number;
  vibe: string;
  revealedAt: Date | null;
  posterCardRef?: string | null;
  customPosterRef?: string | null;
  stylePack: string;
  address?: string | null;
  addressOnPoster?: boolean;
  byob?: boolean;
  visibility?: string;
  designSpec?: string | null;
  posterBgRef?: string | null;
  host: { id: string; name: string };
  rsvps: { userId: string; status: string; checkedInAt: Date | null }[];
};

function guestCount(e: EventCardData, hostId: string) {
  return e.rsvps.filter((r) => r.userId !== hostId && r.status === "in").length;
}

/** public url for an ai background ref (client-safe — no storage import) */
function bgUrl(e: EventCardData) {
  const ref = e.posterBgRef;
  if (!ref) return undefined;
  return ref.startsWith("media:") ? `/api/media/${ref.slice(6)}` : ref;
}

/** Shared event row — discover, home, your nights. */
export default function DiscoverList({
  events,
  viewerId,
  empty,
  past = false,
  rail = false,
}: {
  events: EventCardData[];
  viewerId?: string | null;
  empty?: string;
  past?: boolean;
  /** compact horizontal rows for the narrow "up next" rail — a thumbnail +
   *  one line, so two of them don't tower over the chat */
  rail?: boolean;
}) {
  if (events.length === 0) {
    return (
      <p className="font-quote italic text-smoke">
        {empty ?? "nothing on the calendar yet. be the first ✶ text one sentence."}
      </p>
    );
  }

  if (rail) {
    return (
      <ul className="flex flex-col gap-2">
        {events.map((e) => {
          const inCount = guestCount(e, e.host.id);
          const spotsLeft = Math.max(0, e.capacity - inCount);
          const hosting = viewerId === e.host.id;
          const mine = viewerId ? e.rsvps.find((r) => r.userId === viewerId) : undefined;
          return (
            <li key={e.id}>
              <Link
                href={`/e/${e.slug}`}
                className="stamp group flex items-stretch gap-3 overflow-hidden p-0 text-ink transition-transform hover:-translate-y-0.5 active:scale-[0.99]"
              >
                <span
                  aria-hidden
                  className="relative block aspect-square w-20 shrink-0 overflow-hidden border-r-2 border-ink bg-paper"
                >
                  {e.customPosterRef || e.posterCardRef ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`/api/poster-card/${e.slug}`}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    (() => {
                      const spec = parseDesignSpec(e.designSpec);
                      return (
                        <Poster
                          title={e.title}
                          startsAt={e.startsAt}
                          stylePack={e.stylePack}
                          vibe={e.vibe}
                          spotsLeft={spotsLeft}
                          capacity={e.capacity}
                          palette={paletteFor(spec) ?? undefined}
                          layoutHint={spec?.layout}
                          titleFont={spec?.titleFont}
                          textEffect={spec?.textEffect}
                          paperTint={spec?.paperTint}
                          flair={spec?.flair}
                          posterMode={spec?.posterMode}
                          bgImage={bgUrl(e)}
                        />
                      );
                    })()
                  )}
                </span>
                <span className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 py-1.5 pr-3">
                  <span className="truncate font-bold leading-tight">{e.title}</span>
                  <span className="truncate font-mono text-[10px] tracking-wide text-smoke">
                    {fmtDate(e.startsAt)} · {fmtTime(e.startsAt)}
                  </span>
                  <span className="flex items-center gap-2 font-mono text-[10px] tracking-wide">
                    {hosting ? (
                      <span className="text-flash">hosting</span>
                    ) : mine?.status === "in" ? (
                      <span className="text-flash">you&apos;re in</span>
                    ) : mine?.status === "manifesting" ? (
                      <span className="text-smoke">maybe</span>
                    ) : null}
                    <span className="tnum text-smoke">
                      {spotsLeft > 0 ? `${spotsLeft} left` : "full"}
                    </span>
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {events.map((e) => {
        const inCount = guestCount(e, e.host.id);
        const spotsLeft = Math.max(0, e.capacity - inCount);
        // no "ask" config — urgency is derived: anything starting inside a
        // day with a few open spots IS a "need one more", whether it's a
        // tennis 4th, a dinner +2, or a seat in the car
        const needsPeople =
          !past &&
          spotsLeft > 0 &&
          spotsLeft <= 3 &&
          +e.startsAt - Date.now() < 24 * 3600000;
        const hosting = viewerId === e.host.id;
        const mine = viewerId
          ? e.rsvps.find((r) => r.userId === viewerId)
          : undefined;
        const inside = !!mine?.checkedInAt;
        const going = mine?.status === "in";
        const maybe = mine?.status === "manifesting";

        return (
          <li key={e.id}>
            <Link
              href={`/e/${e.slug}`}
              className={`stamp group flex h-full flex-col overflow-hidden text-ink transition-transform hover:-translate-y-0.5 active:scale-[0.99] ${
                past ? "opacity-80" : ""
              }`}
            >
              {/* the poster — full-bleed, the loud part; chrome (below)
                  stays quiet paper/ink per brand law */}
              <span
                aria-hidden
                className="pointer-events-none relative block aspect-square w-full overflow-hidden border-b-2 border-ink bg-paper"
              >
                {e.customPosterRef || e.posterCardRef ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/api/poster-card/${e.slug}`}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  (() => {
                    const spec = parseDesignSpec(e.designSpec);
                    return (
                      <Poster
                        title={e.title}
                        startsAt={e.startsAt}
                        stylePack={e.stylePack}
                        vibe={e.vibe}
                        // ticket-only by default; hosts can opt the flyer in
                        address={
                          e.addressOnPoster ? e.address ?? undefined : undefined
                        }
                        byob={e.byob}
                        spotsLeft={spotsLeft}
                        capacity={e.capacity}
                        palette={paletteFor(spec) ?? undefined}
                        layoutHint={spec?.layout}
                        titleFont={spec?.titleFont}
                        textEffect={spec?.textEffect}
                        paperTint={spec?.paperTint}
                        flair={spec?.flair}
                        posterMode={spec?.posterMode}
                        bgImage={bgUrl(e)}
                      />
                    );
                  })()
                )}
                {needsPeople && (
                  <span className="tnum absolute right-1.5 top-1.5 bg-pink px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wide text-night">
                    needs {spotsLeft} more
                  </span>
                )}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5 px-2.5 py-2">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="min-w-0 truncate font-bold">{e.title}</span>
                  {!needsPeople && (
                    <span className="tnum shrink-0 font-mono text-xs text-smoke">
                      {past
                        ? e.revealedAt
                          ? "developed"
                          : "happened"
                        : spotsLeft > 0
                          ? `${spotsLeft} left`
                          : "full"}
                    </span>
                  )}
                </span>
                <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 font-mono text-[10px] tracking-wide text-smoke">
                  <span title={eventActivity(e.title, e.vibe)}>
                    {ACTIVITY_GLYPH[eventActivity(e.title, e.vibe)]}
                  </span>
                  <span>
                    {fmtDate(e.startsAt)} · {fmtTime(e.startsAt)}
                  </span>
                  <span className="text-ink/30">·</span>
                  <span>@{e.host.name}</span>
                  {/* flag closed nights — open ones need no chip (discover is
                      all-open anyway); private/unlisted are the ones to spot */}
                  {e.visibility === "private" && (
                    <span className="bg-ink px-1 uppercase tracking-wider text-paper">
                      private
                    </span>
                  )}
                  {e.visibility === "unlisted" && (
                    <span className="bg-butter px-1 uppercase tracking-wider text-ink">
                      unlisted
                    </span>
                  )}
                  {hosting && <span className="text-flash">hosting</span>}
                  {inside && !hosting && (
                    <span className="text-flash">inside</span>
                  )}
                  {going && !hosting && !inside && (
                    <span className="text-flash">you&apos;re in</span>
                  )}
                  {maybe && !hosting && (
                    <span className="text-smoke">maybe</span>
                  )}
                  {/* "developed" only makes sense for a night that already
                      happened — never on something still upcoming */}
                  {past && e.revealedAt && (
                    <span className="text-smoke">✶ developed</span>
                  )}
                </span>
                {e.vibe ? (
                  <span className="truncate font-quote text-xs italic text-smoke/80">
                    {e.vibe}
                  </span>
                ) : null}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
