import type { Metadata } from "next";
import LegalPage, { LegalSection } from "@/components/LegalPage";
import { CONTACT_EMAIL } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "terms ✶ offline",
  description:
    "the deal for using offline: be decent, own your invites, and don't use it to hurt people.",
};

export default function TermsPage() {
  return (
    <LegalPage title="terms" updated="2026-07-16">
      <p className="font-quote text-lg italic text-smoke">
        the deal in one line: host real nights, be decent to the people in the
        room, and don’t use offline to hurt anyone.
      </p>

      <p>
        these terms are the agreement between you and offline when you use the
        service. by using offline you accept them. if you don’t, don’t use it.
      </p>

      <LegalSection heading="who can use it">
        <p>
          you must be at least 18 and able to enter a contract. you’re
          responsible for what happens under your account, so keep your sign-in
          to yourself.
        </p>
      </LegalSection>

      <LegalSection heading="your invites & content">
        <p>
          you own the invites, posters, and photos you create. you give offline
          the permission it needs to host and display them so the product works
          — showing your invite to guests and your shot in the reveal. you’re
          responsible for having the right to share what you post.
        </p>
      </LegalSection>

      <LegalSection heading="house rules">
        <ul className="flex list-disc flex-col gap-1.5 pl-5">
          <li>no harassment, threats, hate, or content that targets people.</li>
          <li>
            no illegal events, and nothing that puts guests’ safety at risk.
          </li>
          <li>
            don’t post someone’s photo or details to shame, dox, or exploit
            them.
          </li>
          <li>don’t break, scrape, or overload the service.</li>
        </ul>
        <p>
          we can remove content or suspend accounts that break these rules.
        </p>
      </LegalSection>

      <LegalSection heading="events happen in the real world">
        <p>
          offline is a tool for organizing gatherings; it doesn’t run them.
          hosts are responsible for their own events, and guests attend at their
          own risk. offline isn’t liable for what happens at an event you host
          or attend.
        </p>
      </LegalSection>

      <LegalSection heading="the service, as-is">
        <p>
          we work to keep offline running, but it’s provided “as is” without
          warranties, and it may change or have downtime. to the extent the law
          allows, offline isn’t liable for indirect or incidental damages from
          your use of the service.
        </p>
      </LegalSection>

      <LegalSection heading="ending it">
        <p>
          you can stop using offline and delete your account any time. we can
          suspend or end access if you break these terms.
        </p>
      </LegalSection>

      <LegalSection heading="changes & contact">
        <p>
          we may update these terms; we’ll change the date above and flag
          anything material in the app. questions —{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="cta-underline text-flash">
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
