import SectionLabel from "@/components/SectionLabel";

/** Upcoming vs past — shared section chrome for event lists. */
export default function EventSections({
  upcoming,
  past,
  upcomingLabel = "upcoming",
  pastLabel = "past",
}: {
  upcoming: React.ReactNode;
  past: React.ReactNode;
  upcomingLabel?: string;
  pastLabel?: string;
}) {
  return (
    <div className="flex flex-col gap-10">
      <section>
        <SectionLabel mark={false}>{upcomingLabel}</SectionLabel>
        {upcoming}
      </section>
      <section>
        <SectionLabel mark={false}>{pastLabel}</SectionLabel>
        {past}
      </section>
    </div>
  );
}
