import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { getEventBySlug } from "@/lib/services";
import { getUserId } from "@/lib/session";
import CameraShot from "@/components/CameraShot";
import ShotHeadline from "@/components/ShotHeadline";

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
  // the host is the door — no stamp needed; saveShot self-stamps their row
  if (event.hostId !== viewerId && !rsvp?.checkedInAt)
    redirect(`/e/${slug}/checkin`);

  return (
    <main className="flex-1 bg-ink text-paper">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-5 py-10">
        <Link
          href={`/e/${slug}`}
          className="cta-underline w-fit font-mono text-sm text-paper/70 hover:text-flash"
        >
          ← back to the page
        </Link>
        <header>
          <ShotHeadline dark />
        </header>
        <CameraShot slug={slug} alreadyShot={!!rsvp?.shotData} />
      </div>
    </main>
  );
}
