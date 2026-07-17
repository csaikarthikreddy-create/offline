import type { Metadata } from "next";
import LegalPage, { LegalSection } from "@/components/LegalPage";
import { CONTACT_EMAIL } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "privacy ✶ offline",
  description:
    "what offline collects, why, and how long we keep it. the short version: as little as we can, and the night's photos are yours.",
};

export default function PrivacyPage() {
  return (
    <LegalPage title="privacy" updated="2026-07-16">
      <p className="font-quote text-lg italic text-smoke">
        the short version: we collect as little as we can, we don’t sell it, and
        the photos from a night belong to the people in the room.
      </p>

      <p>
        this policy explains what offline collects, why, and what you can do
        about it. plain words on purpose. if anything here is unclear, email{" "}
        <a href={`mailto:${CONTACT_EMAIL}`} className="cta-underline text-flash">
          {CONTACT_EMAIL}
        </a>{" "}
        and a human will answer.
      </p>

      <LegalSection heading="what we collect">
        <ul className="flex list-disc flex-col gap-1.5 pl-5">
          <li>
            <strong>account basics</strong> — a display name, and the email or
            phone number you use to sign in. if you arrive through a whatsapp
            invite, that thread’s number.
          </li>
          <li>
            <strong>events &amp; rsvps</strong> — the invites you create or join,
            who’s coming, and the notes you add.
          </li>
          <li>
            <strong>photos</strong> — the single “one shot” you capture at a
            door, and any poster art you upload.
          </li>
          <li>
            <strong>basic usage</strong> — device and log data needed to keep the
            service running and secure. we don’t run third-party ad trackers.
          </li>
        </ul>
      </LegalSection>

      <LegalSection heading="faces & photos">
        <p>
          a “one shot” is visible to the people at that event and shows up in
          the reveal. we don’t run facial recognition, we don’t build a face
          database, and we don’t use your photos to train models. you can delete
          your shot, and deleting your account removes the shots you took.
        </p>
      </LegalSection>

      <LegalSection heading="location">
        <p>
          hosts type an address into an invite; that address is shown to invited
          guests so they can find the room. we don’t track your live location in
          the background.
        </p>
      </LegalSection>

      <LegalSection heading="how we use it">
        <p>
          to run the product: make your invites, show who’s coming, unlock the
          door shot, and assemble the reveal. we use contact details to send
          things you asked for (an invite, a reveal-is-ready nudge). we do not
          sell your personal data.
        </p>
      </LegalSection>

      <LegalSection heading="who sees what">
        <p>
          your events are visible to the people you invite; public invites are
          visible to anyone with the link. we share data with the vendors that
          host and run offline (hosting, storage, messaging) under agreements
          that limit them to serving us, and when the law requires it.
        </p>
      </LegalSection>

      <LegalSection heading="how long we keep it">
        <p>
          we keep your account and events while your account is active. delete
          your account and we remove your personal data within 30 days, except
          the minimum we must retain for legal or security reasons.
        </p>
      </LegalSection>

      <LegalSection heading="your choices">
        <p>
          you can edit your profile, delete an event, delete your shot, or delete
          your account at any time. depending on where you live you may also have
          the right to access, correct, or export your data — email{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="cta-underline text-flash">
            {CONTACT_EMAIL}
          </a>{" "}
          and we’ll take care of it.
        </p>
      </LegalSection>

      <LegalSection heading="children">
        <p>
          offline is for people 18 and over and isn’t directed at children. if
          you believe a minor has given us data, email us and we’ll delete it.
        </p>
      </LegalSection>

      <LegalSection heading="changes">
        <p>
          if we change this policy we’ll update the date at the top and, for
          anything material, tell you in the app before it takes effect.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
