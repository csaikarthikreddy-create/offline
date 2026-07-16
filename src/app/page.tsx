import Link from "next/link";
import { getUser } from "@/lib/session";
import { myEvents, splitEventsByDate, liveNow } from "@/lib/services";
import { daypart } from "@/lib/daypart";
import LiveNowStrip from "@/components/LiveNowStrip";
import AgentChat from "@/components/AgentChat";
import FirstRun from "@/components/FirstRun";
import DiscoverList from "@/components/DiscoverList";
import Landing from "@/components/Landing";
import Logo from "@/components/Logo";
import SectionLabel, { Star } from "@/components/SectionLabel";
import { agentHistory } from "./actions";

export const dynamic = "force-dynamic";

/** The "now" page — a member's home. One rule: only what's live in this
 *  moment. what's running (clocks), the agent, what's next (one card).
 *  The archive lives on /me — nothing here duplicates it. */
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ say?: string }>;
}) {
  const user = await getUser();
  // cold visitors get the pitch; members get the agent
  if (!user) return <Landing />;
  // empty states elsewhere hand their typed sentence here, prefilled
  const { say } = await searchParams;
  const history = await agentHistory();
  const [mine, live] = await Promise.all([myEvents(user.id), liveNow(user.id)]);
  const { upcoming } = splitEventsByDate(mine);
  const next = upcoming.slice(0, 2);
  // brand-new member (no events yet, no agent chats) → show the loop once
  const isNew = mine.length === 0 && history.length === 0;

  return (
    <main className="mx-auto flex flex-1 w-full max-w-xl flex-col gap-8 px-5 py-8 lg:max-w-6xl lg:px-10">
      {/* who + when — one quiet line, not a hero */}
      <header className="flex items-baseline justify-between gap-3">
        <h1>
          <Logo />
        </h1>
        <p className="min-w-0 truncate font-mono text-[10px] tracking-[0.3em] text-smoke">
          good {daypart(new Date())}, @{user.name}
        </p>
      </header>

      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-start lg:gap-14">
        <div className="flex min-w-0 flex-col gap-8">
          {/* first-timers get the 30-second loop, once */}
          {isNew && <FirstRun />}
          {/* the clocks running for you — always first, never below the fold */}
          <LiveNowStrip items={live} />

          {/* the agent — the reason this page exists */}
          <section>
            <SectionLabel className="mb-3">text me your plans</SectionLabel>
            <AgentChat
              joined
              initialHistory={history.map((h) => ({ ...h, role: h.role }))}
              initialInput={say ?? ""}
            />
          </section>
        </div>

        {/* up next — the next thing on your calendar, not your whole archive */}
        <section className="min-w-0 lg:sticky lg:top-24">
          <SectionLabel>up next</SectionLabel>
          {next.length > 0 ? (
            <>
              <DiscoverList events={next} viewerId={user.id} empty="" />
              {upcoming.length > 2 && (
                <p className="mt-2 font-mono text-[10px] tracking-widest text-smoke">
                  +{upcoming.length - 2} more coming up
                </p>
              )}
            </>
          ) : (
            <p className="font-quote italic text-smoke">
              nothing on the calendar ✶ one sentence fixes that.
            </p>
          )}
          <p className="mt-3">
            <Link href="/me/nights" className="cta-underline font-mono text-xs">
              all your hangs →
            </Link>
          </p>
        </section>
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
