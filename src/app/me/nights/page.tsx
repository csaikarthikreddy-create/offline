import { redirect } from "next/navigation";
import { getUser } from "@/lib/session";
import { myEvents, splitEventsByDate } from "@/lib/services";
import EventSections from "@/components/EventSections";
import DiscoverList from "@/components/DiscoverList";
import ProfileBack from "@/components/ProfileBack";
import SectionLabel from "@/components/SectionLabel";

export const dynamic = "force-dynamic";

export default async function NightsPage() {
  const user = await getUser();
  if (!user) redirect("/");

  const { upcoming, past } = splitEventsByDate(await myEvents(user.id));

  return (
    <main className="mx-auto flex flex-1 w-full max-w-xl flex-col px-5 py-10 lg:max-w-6xl lg:px-10">
      <ProfileBack />
      <SectionLabel>your nights</SectionLabel>
      <EventSections
        columns
        upcomingLabel="coming up"
        pastLabel="past"
        upcoming={
          <DiscoverList
            events={upcoming}
            viewerId={user.id}
            empty="nothing coming up. text one sentence. that's all it takes."
          />
        }
        past={
          <DiscoverList
            events={past}
            viewerId={user.id}
            past
            empty="no past nights yet."
          />
        }
      />
    </main>
  );
}
