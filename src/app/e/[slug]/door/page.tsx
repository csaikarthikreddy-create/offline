import { notFound } from "next/navigation";
import { getEventBySlug } from "@/lib/services";
import DoorQR from "@/components/DoorQR";

export const dynamic = "force-dynamic";

export default async function DoorPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-6 px-5 py-10">
      <h1 className="text-4xl font-extrabold tracking-tight">{event.title}</h1>
      <p className="font-mono text-xs tracking-widest text-smoke">
        door screen — point it at their cameras
      </p>
      <DoorQR slug={slug} />
    </main>
  );
}
