import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getEventBySlug } from "@/lib/services";
import { getUserId } from "@/lib/session";
import CameraShot from "@/components/CameraShot";

export const dynamic = "force-dynamic";

export default async function ShotPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();

  const viewerId = await getUserId();
  if (!viewerId) redirect(`/e/${slug}/checkin`);

  const rsvp = await db.rsvp.findUnique({
    where: { eventId_userId: { eventId: event.id, userId: viewerId } },
  });
  if (!rsvp?.checkedInAt) redirect(`/e/${slug}/checkin`);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-6 px-5 py-10">
      <h1 className="text-4xl font-extrabold tracking-tight">one shot</h1>
      <CameraShot slug={slug} alreadyShot={!!rsvp.shotData} />
    </main>
  );
}
