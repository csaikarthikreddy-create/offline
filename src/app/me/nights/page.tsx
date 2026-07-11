import { redirect } from "next/navigation";
import { getUser } from "@/lib/session";
import { myEvents } from "@/lib/services";
import ProfileBack from "@/components/ProfileBack";
import SectionLabel from "@/components/SectionLabel";
import NightsList from "@/components/NightsList";

export const dynamic = "force-dynamic";

export default async function NightsPage() {
  const user = await getUser();
  if (!user) redirect("/");

  const events = await myEvents(user.id);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-5 py-10">
      <ProfileBack />
      <SectionLabel>your nights</SectionLabel>
      <NightsList events={events} userId={user.id} />
    </main>
  );
}
