import SectionLabel from "@/components/SectionLabel";

/** Upcoming vs past — shared section chrome for event lists. */
export default function EventSections({
  upcoming,
  past,
  upcomingLabel = "upcoming",
  pastLabel = "past",
  columns = false,
}: {
  upcoming: React.ReactNode;
  past: React.ReactNode;
  upcomingLabel?: string;
  pastLabel?: string;
  /** Side-by-side upcoming/past on laptop screens. */
  columns?: boolean;
}) {
  return (
    <div
      className={`flex flex-col gap-10 ${
        columns ? "lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-14" : ""
      }`}
    >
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
