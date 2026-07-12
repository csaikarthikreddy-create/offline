import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getEventBySlug } from "@/lib/services";
import { getUserId } from "@/lib/session";
import CheckinFlow from "@/components/CheckinFlow";

export const dynamic = "force-dynamic";

export default async function CheckinPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();
  const viewerId = await getUserId();
  const rsvp = viewerId
    ? await db.rsvp.findUnique({
        where: { eventId_userId: { eventId: event.id, userId: viewerId } },
      })
    : null;

  return (
    <main className="mx-auto flex flex-1 w-full max-w-xl flex-col gap-6 px-5 py-10">
      <Link href={`/e/${slug}`} className="cta-underline w-fit font-mono text-sm">
        ← back to the night
      </Link>
      <h1 className="text-4xl font-extrabold tracking-tight">{event.title}</h1>
      <p className="font-mono text-xs tracking-widest text-smoke">the door</p>
      <Suspense
        fallback={
          <p className="animate-pulse font-mono text-sm text-smoke">
            at the door…
          </p>
        }
      >
        <CheckinFlow
          slug={slug}
          joined={!!viewerId}
          checkedIn={!!rsvp?.checkedInAt}
          tookShot={!!rsvp?.shotData}
        />
      </Suspense>
    </main>
  );
}
