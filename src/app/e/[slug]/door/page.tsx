import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getEventBySlug } from "@/lib/services";
import { getUserId } from "@/lib/session";
import DoorQR from "@/components/DoorQR";

export const dynamic = "force-dynamic";

/** Host-only: the rotating door screen. Guests get bounced to the page. */
export default async function DoorPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();

  const viewerId = await getUserId();
  if (viewerId !== event.hostId) redirect(`/e/${slug}`);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-6 px-5 py-10">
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
        <p className="mt-2 font-mono text-xs tracking-widest text-smoke">
          they knock · you stamp. point the qr at their cameras.
        </p>
      </div>
      <DoorQR slug={slug} />
      <Link href={`/e/${slug}`} className="cta-underline w-fit font-mono text-sm">
        ← back to the night
      </Link>
    </main>
  );
}
