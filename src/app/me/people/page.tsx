import { redirect } from "next/navigation";
import { getUser } from "@/lib/session";
import { myConnections } from "@/lib/services";
import { seasonOf } from "@/lib/stamps";
import ProfileBack from "@/components/ProfileBack";
import SectionLabel, { Star } from "@/components/SectionLabel";
import PeopleList from "@/components/PeopleList";

export const dynamic = "force-dynamic";

export default async function PeoplePage() {
  const user = await getUser();
  if (!user) redirect("/");

  const connections = await myConnections(user.id);

  // the cast, grouped by the season you met them — same concept as the
  // rolls and the passport: your life in chapters
  const seasons: { key: string; conns: typeof connections }[] = [];
  for (const c of connections) {
    const key = seasonOf(new Date(c.eventAt));
    let g = seasons.find((x) => x.key === key);
    if (!g) {
      g = { key, conns: [] };
      seasons.push(g);
    }
    g.conns.push(c);
  }
  // newest season first (connections already come newest-first)

  return (
    <main className="mx-auto flex flex-1 w-full max-w-xl flex-col px-5 py-10 lg:max-w-6xl lg:px-10">
      <ProfileBack />
      <SectionLabel
        note={
          connections.length
            ? `${connections.length} ${connections.length === 1 ? "face" : "faces"}`
            : undefined
        }
      >
        your cast
      </SectionLabel>
      {connections.length === 0 ? (
        <PeopleList connections={[]} />
      ) : (
        <div className="flex flex-col gap-7">
          {seasons.map(({ key, conns }) => (
            <section key={key}>
              {/* only tag a season divider when there's more than one — a
                  single season under "your cast" needs no second heading */}
              {seasons.length > 1 && (
                <SectionLabel mark={false} className="mb-2 text-smoke">
                  {key}
                </SectionLabel>
              )}
              <PeopleList connections={conns} />
            </section>
          ))}
        </div>
      )}
      <p className="mt-8 font-mono text-[10px] tracking-widest text-smoke">
        the text button unlocks only after a double yes <Star className="text-smoke" />
      </p>
    </main>
  );
}
