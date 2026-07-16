import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { categoryById, CATEGORIES } from "@/lib/categories";
import { categoryEvents } from "@/lib/services";
import { getUser } from "@/lib/session";
import { CategoryImage } from "@/components/CategoryCard";
import DiscoverList from "@/components/DiscoverList";
import SectionLabel, { EchoTitle, Star } from "@/components/SectionLabel";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ category: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const cat = categoryById((await params).category);
  if (!cat) return { title: "offline" };
  return {
    title: `${cat.label} · offline`,
    description: cat.blurb,
  };
}

/** One browse category: the pitch, the create door (public or private),
 *  and every public upcoming event filed here. Private nights never list. */
export default async function CategoryPage({ params }: Props) {
  const cat = categoryById((await params).category);
  if (!cat) notFound();

  const [user, events] = await Promise.all([getUser(), categoryEvents(cat.id)]);

  /** CTA → agent chat with a prefilled sentence; cold visitors join first. */
  const createHref = (privately: boolean) => {
    const sentence = privately ? `${cat.prompt}keep it private — ` : cat.prompt;
    const home = `/?prefill=${encodeURIComponent(sentence)}`;
    return user ? home : `/join?return=${encodeURIComponent(home)}`;
  };

  return (
    <main className="mx-auto flex flex-1 w-full max-w-xl flex-col gap-8 px-5 py-8 lg:max-w-6xl lg:px-10">
      <nav className="flex flex-wrap gap-x-3 gap-y-1">
        {CATEGORIES.map((c) => (
          <Link
            key={c.id}
            href={`/c/${c.id}`}
            className={`font-mono text-[10px] lowercase tracking-widest ${
              c.id === cat.id
                ? "border-b-2 border-flash font-bold text-ink"
                : "text-smoke hover:text-ink"
            }`}
          >
            {c.label}
          </Link>
        ))}
      </nav>

      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] lg:items-start lg:gap-14">
        {/* the pitch — image + one line + the two doors in */}
        <header className="flex flex-col gap-5">
          <div className="rotate-1 border-2 border-ink shadow-[7px_7px_0_var(--color-butter)]">
            <CategoryImage category={cat} className="aspect-[4/3] w-full" />
          </div>
          <div>
            <EchoTitle>{cat.label}</EchoTitle>
            <p className="mt-2 font-quote text-lg italic text-smoke">{cat.blurb}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3.5">
            <Link
              href={createHref(false)}
              className="border-4 border-ink bg-ink px-5 py-3.5 text-base font-bold text-paper transition-colors hover:border-flash hover:bg-flash"
            >
              host one →
            </Link>
            <Link
              href={createHref(true)}
              className="cta-underline font-mono text-sm text-smoke"
              title="never listed here — guests come through your invite links"
            >
              keep it private instead
            </Link>
          </div>
          <p className="font-mono text-[10px] tracking-widest text-smoke">
            public events list below <Star /> private ones never do
          </p>
        </header>

        {/* the public roster for this category */}
        <section className="min-w-0">
          <SectionLabel>public events</SectionLabel>
          <DiscoverList
            events={events}
            viewerId={user?.id}
            empty={`nothing on the ${cat.id === "more" ? "" : `${cat.label} `}calendar yet ✶ host the first one.`}
          />
        </section>
      </div>

      <p className="mt-auto pt-6">
        <Link href="/discover" className="cta-underline font-mono text-xs">
          ← everything happening on offline
        </Link>
      </p>
    </main>
  );
}
