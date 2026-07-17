import Link from "next/link";
import { Star } from "./SectionLabel";

/** The real footer — the credibility layer every product needs and student
 *  projects skip: who made this, how to reach them, and the legal doors
 *  (privacy / terms). Kept in the product's voice, but plainly legible.
 *  One footer, used on the landing and the member home, so they read as
 *  one site. Update CONTACT to a real inbox before launch. */
export const CONTACT_EMAIL = "offline@gmail.com";

export default function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-auto border-t-2 border-ink pt-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        {/* the motto — the shout, unchanged */}
        <p className="font-mono text-[11px] tracking-[0.18em] text-smoke">
          one page <Star className="text-smoke" /> one shot{" "}
          <Star className="text-smoke" /> no feed{" "}
          <Star className="text-smoke" /> no guilt
        </p>

        {/* the doors — plain, legible, always reachable */}
        <nav
          aria-label="site"
          className="flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[11px] tracking-[0.12em] text-smoke"
        >
          <Link href="/about" className="cta-underline hover:text-ink">
            about
          </Link>
          <Link href="/privacy" className="cta-underline hover:text-ink">
            privacy
          </Link>
          <Link href="/terms" className="cta-underline hover:text-ink">
            terms
          </Link>
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="cta-underline hover:text-ink"
          >
            contact
          </a>
        </nav>
      </div>

      <p className="mt-5 font-mono text-[10px] tracking-[0.12em] text-smoke">
        © {year} offline. made for people who show up.
      </p>
    </footer>
  );
}
