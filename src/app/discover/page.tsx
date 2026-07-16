import Link from "next/link";
import { getUser } from "@/lib/session";
import { CATEGORIES } from "@/lib/categories";
import { discoverEvents, pastEvents } from "@/lib/services";
import DiscoverList from "@/components/DiscoverList";
import EventSections from "@/components/EventSections";
import SectionLabel, { EchoTitle } from "@/components/SectionLabel";

export const dynamic = "force-dynamic";

/** Every upcoming night on offline — the one browse surface. */
export default async function DiscoverPage() {
  const user = await getUser();
  const [upcoming, past] = await Promise.all([
    discoverEvents(),
    pastEvents(30),
  ]);

  return (
    <main className="mx-auto flex flex-1 w-full max-w-xl flex-col gap-7 px-5 py-8 lg:max-w-6xl lg:px-10">
      <header>
        <SectionLabel>discover</SectionLabel>
        <EchoTitle>what&apos;s happening</EchoTitle>
      </header>

      {/* browse doors — each category has its own page + create flow */}
      <nav aria-label="categories" className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <Link
            key={c.id}
            href={`/c/${c.id}`}
            className="border-2 border-ink px-3 py-1.5 font-mono text-[10px] font-bold lowercase tracking-widest transition-colors hover:bg-ink hover:text-paper"
          >
            {c.label}
          </Link>
        ))}
      </nav>

      <EventSections
        columns
        upcoming={
          <DiscoverList
            events={upcoming}
            viewerId={user?.id}
            empty="nothing coming up. text one sentence ✶ be first."
          />
        }
        past={
          <DiscoverList
            events={past}
            viewerId={user?.id}
            past
            empty="no past hangs yet."
          />
        }
      />

      <footer className="mt-auto">
        <Link href="/" className="cta-underline font-mono text-sm">
          ← text the agent to host one
        </Link>
      </footer>
    </main>
  );
}
