import { redirect } from "next/navigation";
import { getUser } from "@/lib/session";
import { myConnections } from "@/lib/services";
import ProfileBack from "@/components/ProfileBack";
import SectionLabel, { Star } from "@/components/SectionLabel";
import PeopleList from "@/components/PeopleList";

export const dynamic = "force-dynamic";

export default async function PeoplePage() {
  const user = await getUser();
  if (!user) redirect("/");

  const connections = await myConnections(user.id);

  return (
    <main className="mx-auto flex flex-1 w-full max-w-xl flex-col px-5 py-10 lg:max-w-6xl lg:px-10">
      <ProfileBack />
      <SectionLabel>your people</SectionLabel>
      <PeopleList connections={connections} />
      <p className="mt-8 font-mono text-[10px] tracking-widest text-smoke">
        the text button unlocks only after a double yes <Star className="text-smoke" />
      </p>
    </main>
  );
}
