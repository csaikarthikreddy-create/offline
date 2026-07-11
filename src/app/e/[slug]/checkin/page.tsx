import { notFound } from "next/navigation";
import { getEventBySlug } from "@/lib/services";
import { getUserId } from "@/lib/session";
import CheckinFlow from "@/components/CheckinFlow";

export const dynamic = "force-dynamic";

export default async function CheckinPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const { slug } = await params;
  const { t } = await searchParams;
  const event = await getEventBySlug(slug);
  if (!event) notFound();
  const viewerId = await getUserId();

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-6 px-5 py-10">
      <h1 className="text-4xl font-extrabold tracking-tight">{event.title}</h1>
      <p className="font-mono text-xs tracking-widest text-smoke">the door</p>
      <CheckinFlow slug={slug} token={t ?? null} joined={!!viewerId} />
    </main>
  );
}
