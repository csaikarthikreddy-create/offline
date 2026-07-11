import Link from "next/link";
import { getUser } from "@/lib/session";
import { myEvents } from "@/lib/services";
import AgentChat from "@/components/AgentChat";
import Logo from "@/components/Logo";
import SectionLabel, { Star } from "@/components/SectionLabel";
import { agentHistory } from "./actions";

export const dynamic = "force-dynamic";

/** The landing IS the agent. Text one sentence → get a party. */
export default async function Home() {
  const user = await getUser();
  const history = user ? await agentHistory() : [];
  const events = user ? await myEvents(user.id) : [];

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-10 px-5 py-10">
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

      {events.length > 0 && (
        <section>
          <SectionLabel>your nights</SectionLabel>
          <ul className="flex flex-col gap-2">
            {events.map((e) => (
              <li key={e.id}>
                <Link
                  href={`/e/${e.slug}`}
                  className="flex items-baseline justify-between gap-3 border-2 border-ink bg-paper px-4 py-3 text-ink transition-colors hover:border-flash"
                >
                  <span className="truncate font-bold">{e.title}</span>
                  <span className="tnum font-mono text-xs text-smoke">
                    {e.hostId === user?.id && (
                      <span className="mr-2 text-flash">hosting</span>
                    )}
                    {
                      e.rsvps.filter(
                        (r) => r.status === "in" && r.userId !== e.hostId,
                      ).length
                    }
                    /{e.capacity}
                    {e.revealedAt ? " ✶ developed" : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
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
