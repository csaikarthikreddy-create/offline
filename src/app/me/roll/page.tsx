import { redirect } from "next/navigation";
import { getUser } from "@/lib/session";
import { visibleShots } from "@/lib/services";
import ProfileBack from "@/components/ProfileBack";
import SectionLabel from "@/components/SectionLabel";
import ShotGallery from "@/components/ShotGallery";

export const dynamic = "force-dynamic";

export default async function FilmRollPage() {
  const user = await getUser();
  if (!user) redirect("/");

  const shots = await visibleShots(user.id, user.id);

  return (
    <main className="mx-auto flex flex-1 w-full max-w-xl flex-col px-5 py-10 lg:max-w-6xl lg:px-10">
      <ProfileBack />
      <SectionLabel>your film roll</SectionLabel>
      <ShotGallery shots={shots} />
    </main>
  );
}
