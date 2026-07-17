import Link from "next/link";
import { EchoTitle } from "./SectionLabel";
import SiteFooter from "./SiteFooter";

/** Shared shell for the static/legal pages (about, privacy, terms) so they
 *  all read as one document set: paper sheet, echo title, a mono "last
 *  updated" stamp, readable body measure, and the site footer. Content is
 *  passed as children; the shell owns the chrome. */
export default function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  /** ISO date string — printed as the "last updated" stamp */
  updated?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-5 py-10 lg:px-8">
      <header className="flex flex-col gap-3">
        <Link
          href="/"
          className="cta-underline w-fit font-mono text-[11px] tracking-[0.2em] text-smoke"
        >
          ← offline
        </Link>
        <EchoTitle className="text-4xl sm:text-5xl">{title}</EchoTitle>
        {updated && (
          <p className="font-mono text-[10px] tracking-[0.2em] text-smoke">
            last updated ✶{" "}
            {new Date(updated).toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        )}
      </header>

      <div className="legal-prose flex flex-col gap-6 text-[15px] leading-relaxed text-ink">
        {children}
      </div>

      <SiteFooter />
    </main>
  );
}

/** A titled section inside a legal page — mono kicker + body. */
export function LegalSection({
  heading,
  children,
}: {
  heading: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-display text-lg font-bold lowercase text-ink">
        {heading}
      </h2>
      {children}
    </section>
  );
}
