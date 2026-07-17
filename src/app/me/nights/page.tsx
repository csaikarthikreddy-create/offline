import { redirect } from "next/navigation";
import { getUser } from "@/lib/session";
import { myEvents, splitEventsByDate } from "@/lib/services";
import { seasonOf } from "@/lib/stamps";
import DiscoverList from "@/components/DiscoverList";
import ProfileBack from "@/components/ProfileBack";
import SectionLabel from "@/components/SectionLabel";

export const dynamic = "force-dynamic";

export default async function NightsPage() {
  const user = await getUser();
  if (!user) redirect("/");

  const { upcoming, past } = splitEventsByDate(await myEvents(user.id));

  // past hangs group into seasons — your record in chapters, same concept
  // as the rolls, the passport, the cast. upcoming stays its own shelf.
  const seasons: { key: string; events: typeof past }[] = [];
  for (const e of past) {
    const key = seasonOf(new Date(e.startsAt));
    let g = seasons.find((x) => x.key === key);
    if (!g) {
      g = { key, events: [] };
      seasons.push(g);
    }
    g.events.push(e);
  }

  return (
    <main className="mx-auto flex flex-1 w-full max-w-xl flex-col px-5 py-10 lg:max-w-6xl lg:px-10">
      <ProfileBack />
      <SectionLabel>your hangs</SectionLabel>

      <div className="mt-1 flex flex-col gap-7">
        <section>
          <SectionLabel note={upcoming.length || undefined}>
            coming up
          </SectionLabel>
          <DiscoverList
            events={upcoming}
            viewerId={user.id}
            empty="nothing coming up. text one sentence — that's all it takes."
          />
        </section>

        {seasons.length === 0 ? (
          <section>
            <SectionLabel>past</SectionLabel>
            <DiscoverList events={[]} viewerId={user.id} past empty="no past hangs yet." />
          </section>
        ) : (
          seasons.map(({ key, events }) => (
            <section key={key}>
              <SectionLabel
                note={`${events.length} ${events.length === 1 ? "hang" : "hangs"}`}
              >
                {key}
              </SectionLabel>
              <DiscoverList events={events} viewerId={user.id} past />
            </section>
          ))
        )}
      </div>
    </main>
  );
}
