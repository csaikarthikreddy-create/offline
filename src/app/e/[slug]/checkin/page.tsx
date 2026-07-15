import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { hasEventAccess, getEventBySlug, eventPhase, DOORS_OPEN_BEFORE_MS } from "@/lib/services";
import { getUserId } from "@/lib/session";
import CheckinFlow from "@/components/CheckinFlow";
import { daypart } from "@/lib/daypart";

const fmtDoors = (d: Date) =>
  d
    .toLocaleString("en-US", {
      weekday: "long",
      hour: "numeric",
      minute: "2-digit",
    })
    .toLowerCase();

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
  if (!(await hasEventAccess(event, viewerId))) notFound();
  const rsvp = viewerId
    ? await db.rsvp.findUnique({
        where: { eventId_userId: { eventId: event.id, userId: viewerId } },
      })
    : null;
  const phase = eventPhase(event);

  return (
    <main className="mx-auto flex flex-1 w-full max-w-xl flex-col gap-6 px-5 py-10">
      <Link href={`/e/${slug}`} className="cta-underline w-fit font-mono text-sm">
        ← back to the page
      </Link>
      <div>
        <p className="font-mono text-[10px] tracking-[0.3em] text-smoke">
          <span className="text-ink">✶</span> the door
        </p>
        <h1
          className="mt-1 text-4xl font-extrabold lowercase tracking-tight"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {event.title}
        </h1>
      </div>
      {phase === "upcoming" ? (
        <div className="border-2 border-dashed border-ink/40 bg-paper/60 p-4">
          <p className="font-quote text-lg italic text-ink">
            the door isn&apos;t open yet.
          </p>
          <p className="mt-1 font-mono text-xs text-smoke">
            doors open{" "}
            {fmtDoors(new Date(+event.startsAt - DOORS_OPEN_BEFORE_MS))} ✶ an
            hour before the {daypart(event.startsAt)} starts.
          </p>
        </div>
      ) : phase === "over" ? (
        <div className="border-2 border-dashed border-ink/40 bg-paper/60 p-4">
          <p className="font-quote text-lg italic text-ink">
            that {daypart(event.startsAt)} already happened.
          </p>
          <p className="mt-1 font-mono text-xs text-smoke">
            the door is closed ✶{" "}
            {rsvp?.checkedInAt ? (
              <Link href={`/e/${slug}/reveal`} className="cta-underline text-ink">
                see the reveal →
              </Link>
            ) : (
              "catch the next one."
            )}
          </p>
        </div>
      ) : phase === "canceled" ? (
        <div className="border-2 border-dashed border-ink/40 bg-paper/60 p-4">
          <p className="font-quote text-lg italic text-ink">
            this {daypart(event.startsAt)} was called off.
          </p>
        </div>
      ) : (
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
      )}
    </main>
  );
}
