import { redirect } from "next/navigation";
import { getUser } from "@/lib/session";
import { myEvents, splitEventsByDate } from "@/lib/services";
import EventSections from "@/components/EventSections";
import NightsList from "@/components/NightsList";
import ProfileBack from "@/components/ProfileBack";
import SectionLabel from "@/components/SectionLabel";

export const dynamic = "force-dynamic";

export default async function NightsPage() {
  const user = await getUser();
  if (!user) redirect("/");

  const { upcoming, past } = splitEventsByDate(await myEvents(user.id));

  return (
    <main className="mx-auto flex flex-1 w-full max-w-xl flex-col px-5 py-10">
      <ProfileBack />
      <SectionLabel>your nights</SectionLabel>
      <EventSections
        upcomingLabel="coming up"
        pastLabel="past"
        upcoming={
          <NightsList events={upcoming} userId={user.id} />
        }
        past={
          <NightsList events={past} userId={user.id} past />
        }
      />
    </main>
  );
}
