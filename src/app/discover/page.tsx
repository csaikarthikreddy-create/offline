import Link from "next/link";
import { getUser } from "@/lib/session";
import { discoverEvents } from "@/lib/services";
import CategoryBrowse from "@/components/CategoryBrowse";
import DiscoverList from "@/components/DiscoverList";
import SectionLabel, { EchoTitle } from "@/components/SectionLabel";

export const dynamic = "force-dynamic";

/** Every upcoming night on offline — the one browse surface, forward-only.
 *  Organized by how soon you'd have to move: today first (the "say yes right
 *  now" shelf), then the horizon. Browsing is by category (the tiles above) —
 *  the old activity chips just duplicated that. Past nights live in your own
 *  record (/me), never here — discover sells what's next. */
export default async function DiscoverPage() {
  const user = await getUser();
  const upcoming = await discoverEvents();

  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);

  const today = upcoming.filter((e) => e.startsAt <= endOfToday);
  // everything past today collapses into one forward list — "this week" and
  // "on the horizon" were two shelves that just read as repetition
  const later = upcoming.filter((e) => e.startsAt > endOfToday);

  return (
    <main className="mx-auto flex flex-1 w-full max-w-xl flex-col gap-6 px-5 py-8 lg:max-w-6xl lg:px-10">
      <header>
        <SectionLabel>discover</SectionLabel>
        <EchoTitle>what&apos;s happening</EchoTitle>
      </header>

      <CategoryBrowse />

      <div className="flex flex-col gap-7 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-14">
        {/* the "say yes right now" shelf — boxed so today reads as the hero
            of the page, not just another list */}
        <section className="border-2 border-ink bg-paper/70 p-4 shadow-[4px_4px_0_var(--color-butter)] lg:col-span-2">
          <SectionLabel note={today.length > 0 ? `${today.length} on` : undefined}>
            today
          </SectionLabel>
          {today.length > 0 ? (
            <DiscoverList events={today} viewerId={user?.id} />
          ) : (
            /* the agent lives on the now page — discover just points to it,
               it doesn't grow a second input box */
            <p className="font-quote italic text-smoke">
              nothing today.{" "}
              <Link href="/" className="cta-underline not-italic text-ink">
                text the agent
              </Link>{" "}
              to start one ✶
            </p>
          )}
        </section>

        {later.length > 0 && (
          <section className="lg:col-span-2">
            <SectionLabel note={`${later.length} coming up`}>on the horizon</SectionLabel>
            <DiscoverList events={later} viewerId={user?.id} />
          </section>
        )}
      </div>

      <footer className="mt-auto">
        <Link href="/" className="cta-underline font-mono text-sm">
          ← text the agent to host one
        </Link>
      </footer>
    </main>
  );
}
