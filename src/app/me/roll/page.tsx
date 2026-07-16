import { redirect } from "next/navigation";
import { getUser } from "@/lib/session";
import { developingShotCount, visibleShots } from "@/lib/services";
import ProfileBack from "@/components/ProfileBack";
import SectionLabel from "@/components/SectionLabel";
import ShotGallery from "@/components/ShotGallery";

export const dynamic = "force-dynamic";

export default async function FilmRollPage() {
  const user = await getUser();
  if (!user) redirect("/");

  const [shots, developing] = await Promise.all([
    visibleShots(user.id, user.id),
    developingShotCount(user.id),
  ]);

  return (
    <main className="mx-auto flex flex-1 w-full max-w-xl flex-col px-5 py-10 lg:max-w-6xl lg:px-10">
      <ProfileBack />
      <SectionLabel>your film roll</SectionLabel>
      <ShotGallery shots={shots} />
      {developing > 0 && (
        <p className="mt-6 w-fit border-2 border-dashed border-ink/40 bg-paper/60 px-3 py-1.5 font-mono text-[10px] tracking-widest text-smoke">
          {developing} in the darkroom ✶ shots develop 12h after the hang
        </p>
      )}
    </main>
  );
}
