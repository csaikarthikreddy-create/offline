import Link from "next/link";
import { getUser } from "@/lib/session";
import { discoverEvents, myEvents, splitEventsByDate } from "@/lib/services";
import AgentChat from "@/components/AgentChat";
import DiscoverList from "@/components/DiscoverList";
import Landing from "@/components/Landing";
import EventSections from "@/components/EventSections";
import NightsList from "@/components/NightsList";
import Logo from "@/components/Logo";
import SectionLabel, { Star } from "@/components/SectionLabel";
import { agentHistory } from "./actions";

export const dynamic = "force-dynamic";

/** The landing IS the agent. Text one sentence → get a party. */
export default async function Home() {
  const user = await getUser();
  // cold visitors get the pitch; members get the agent
  if (!user) return <Landing />;
  const history = user ? await agentHistory() : [];
  const [mine, upcoming] = await Promise.all([
    user ? myEvents(user.id) : Promise.resolve([]),
    discoverEvents(),
  ]);
  const preview = upcoming.slice(0, 5);
  const { upcoming: myUpcoming, past: myPast } = user
    ? splitEventsByDate(mine)
    : { upcoming: [], past: [] };

  return (
    <main className="mx-auto flex flex-1 w-full max-w-xl flex-col gap-10 px-5 py-10">
      <header>
        <h1>
          <Logo size="hero" />
        </h1>
        <p className="mt-3 font-quote text-lg italic text-smoke">
          text one sentence. get a party. phones down at the door.
          <br />
          <Star /> the night develops in the morning <Star />
        </p>
      </header>

      <AgentChat
        joined={!!user}
        initialHistory={history.map((h) => ({ ...h, role: h.role }))}
      />

      <section>
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <SectionLabel className="mb-0">what&apos;s happening</SectionLabel>
          {upcoming.length > 0 && (
            <Link
              href="/discover"
              className="cta-underline font-mono text-[10px] tracking-widest text-smoke"
            >
              all nights →
            </Link>
          )}
        </div>
        <DiscoverList
          events={preview}
          viewerId={user?.id}
          empty="nothing on the calendar yet. text one sentence — be first."
        />
      </section>

      {user && (myUpcoming.length > 0 || myPast.length > 0) && (
        <section>
          <SectionLabel>your nights</SectionLabel>
          <EventSections
            upcomingLabel="coming up"
            pastLabel="past"
            upcoming={
              <NightsList events={myUpcoming} userId={user.id} />
            }
            past={
              <NightsList events={myPast} userId={user.id} past />
            }
          />
        </section>
      )}

      <footer className="mt-auto pt-8">
        <p className="font-mono text-[10px] tracking-widest text-smoke">
          one page <Star className="text-smoke" /> one shot{" "}
          <Star className="text-smoke" /> no feed{" "}
          <Star className="text-smoke" /> no guilt
        </p>
      </footer>
    </main>
  );
}
