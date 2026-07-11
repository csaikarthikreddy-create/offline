import Link from "next/link";
import { getUser } from "@/lib/session";
import { discoverEvents, pastEvents } from "@/lib/services";
import DiscoverList from "@/components/DiscoverList";
import EventSections from "@/components/EventSections";
import SectionLabel from "@/components/SectionLabel";

export const dynamic = "force-dynamic";

/** Every upcoming night on offline — the one browse surface. */
export default async function DiscoverPage() {
  const user = await getUser();
  const [upcoming, past] = await Promise.all([
    discoverEvents(),
    pastEvents(30),
  ]);

  return (
    <main className="mx-auto flex flex-1 w-full max-w-xl flex-col gap-10 px-5 py-10">
      <header>
        <SectionLabel>discover</SectionLabel>
        <h1
          className="text-4xl font-extrabold lowercase leading-none tracking-tight"
          style={{ fontFamily: "var(--font-display)" }}
        >
          what&apos;s happening
        </h1>
        <p className="mt-2 font-quote text-sm italic text-smoke">
          upcoming first, then the archive. tap in — no feed, just the calendar.
        </p>
      </header>

      <EventSections
        upcoming={
          <DiscoverList
            events={upcoming}
            viewerId={user?.id}
            empty="nothing coming up. text one sentence — be first."
          />
        }
        past={
          <DiscoverList
            events={past}
            viewerId={user?.id}
            past
            empty="no past nights yet."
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
