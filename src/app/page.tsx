import Link from "next/link";
import { getUser } from "@/lib/session";
import { myEvents } from "@/lib/services";
import AgentChat from "@/components/AgentChat";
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
        <h1 className="text-6xl font-extrabold tracking-tighter">offline</h1>
        <p className="mt-3 font-quote text-lg italic text-smoke">
          text one sentence. get a party. phones down at the door —
          the night develops in the morning.
        </p>
      </header>

      <AgentChat
        joined={!!user}
        initialHistory={history.map((h) => ({ ...h, role: h.role }))}
      />

      {events.length > 0 && (
        <section>
          <h2 className="mb-2 font-mono text-xs tracking-widest text-smoke">
            your nights
          </h2>
          <ul className="flex flex-col gap-2">
            {events.map((e) => (
              <li key={e.id}>
                <Link
                  href={`/e/${e.slug}`}
                  className="flex items-baseline justify-between border-2 border-ink px-4 py-3 transition-colors hover:border-vermilion"
                >
                  <span className="font-bold">{e.title}</span>
                  <span className="tnum font-mono text-xs text-smoke">
                    {e.rsvps.filter((r) => r.status === "in").length}/{e.capacity}
                    {e.revealedAt ? " · developed" : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className="mt-auto pt-8">
        <p className="font-mono text-[10px] tracking-widest text-smoke">
          one page · one shot · no feed · no guilt
        </p>
      </footer>
    </main>
  );
}
