import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { LegalSection } from "@/components/LegalPage";
import { CONTACT_EMAIL } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "about ✶ offline",
  description:
    "offline is the invite link that puts phones down. one sentence in, a real poster out, one shot at the door, and the whole night develops 12 hours later.",
};

export default function AboutPage() {
  return (
    <LegalPage title="about">
      <p className="font-quote text-xl italic text-smoke">
        offline is the invite link that puts phones down.
      </p>

      <p>
        we make one thing: a way to get people in the same room without turning
        the night into content. text one sentence — “dumplings friday, my
        place” — and get back a real poster-grade invite with rsvp built in. no
        app to install, no account to make, just a link.
      </p>

      <LegalSection heading="the loop">
        <p>
          the page is the poster: one sentence makes an invite worth sharing.
          one shot at the door: the qr unlocks exactly one photo per person — no
          retakes, no scrolling, no gallery to perform for. twelve hours later,
          the reveal: everyone’s shots develop at once, grainy and stamped, and
          that’s the only record the night leaves behind.
        </p>
      </LegalSection>

      <LegalSection heading="why">
        <p>
          the best nights don’t happen through a screen. we think the phone
          should get you to the room and then get out of the way. offline is
          built around that one idea — everything else is in service of putting
          it down.
        </p>
      </LegalSection>

      <LegalSection heading="who">
        <p>
          offline is an independent project, built small and iterated in the
          open. questions, ideas, or you want to host on it —{" "}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="cta-underline text-flash"
          >
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </LegalSection>

      <p className="pt-2">
        <Link
          href="/"
          className="inline-block border-2 border-ink bg-butter px-5 py-2.5 font-mono text-sm font-bold tracking-wide text-night shadow-[4px_4px_0_var(--color-ink)]"
        >
          text one sentence →
        </Link>
      </p>
    </LegalPage>
  );
}
