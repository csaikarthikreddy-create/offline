import { getUser } from "@/lib/session";
import { myEvents, splitEventsByDate, liveNow } from "@/lib/services";
import LiveNowStrip from "@/components/LiveNowStrip";
import AgentChat from "@/components/AgentChat";
import DiscoverList from "@/components/DiscoverList";
import Landing from "@/components/Landing";
import EventSections from "@/components/EventSections";
import Logo from "@/components/Logo";
import Mission from "@/components/Mission";
import SectionLabel, { Star } from "@/components/SectionLabel";
import { agentHistory } from "./actions";

export const dynamic = "force-dynamic";

/** The landing IS the agent. Text one sentence → get people together. */
export default async function Home() {
  const user = await getUser();
  // cold visitors get the pitch; members get the agent
  if (!user) return <Landing />;
  const history = user ? await agentHistory() : [];
  const [mine, live] = await Promise.all([myEvents(user.id), liveNow(user.id)]);
  const { upcoming: myUpcoming, past: myPast } = user
    ? splitEventsByDate(mine)
    : { upcoming: [], past: [] };

  return (
    <main className="mx-auto flex flex-1 w-full max-w-xl flex-col gap-10 px-5 py-10 lg:max-w-6xl lg:px-10">
      <div className="flex flex-col gap-10 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-start lg:gap-14">
        <div className="flex min-w-0 flex-col gap-10">
          <header>
            <h1>
              <Logo size="hero" />
            </h1>
            <p className="mt-3 font-quote text-lg italic text-smoke">
              text one sentence. get people together. phones down at the door.
              <br />
              <Star /> every shot develops in 12 hours <Star />
            </p>
            <div className="mt-5">
              <Mission compact />
            </div>
          </header>

          {/* the clocks running for you — reveal/taps never hide behind
              the event page; the latest one is always one tap away */}
          <LiveNowStrip items={live} />

          <AgentChat
            joined={!!user}
            initialHistory={history.map((h) => ({ ...h, role: h.role }))}
          />
        </div>

      {user && (myUpcoming.length > 0 || myPast.length > 0) && (
        <section className="min-w-0 lg:sticky lg:top-24">
          <SectionLabel>your hangs</SectionLabel>
          <EventSections
            upcomingLabel="coming up"
            pastLabel="past"
            upcoming={
              <DiscoverList
                events={myUpcoming}
                viewerId={user.id}
                empty="nothing coming up. text one sentence. that's all it takes."
              />
            }
            past={
              <DiscoverList
                events={myPast}
                viewerId={user.id}
                past
                empty="no past hangs yet."
              />
            }
          />
        </section>
      )}
      </div>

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
