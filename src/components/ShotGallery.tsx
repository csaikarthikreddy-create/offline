import Polaroid from "./Polaroid";

/** Your film roll — each polaroid is one night. Only nights you shared
 *  are visible to anyone else (enforced at the API when served). */
export default function ShotGallery({
  shots,
}: {
  shots: {
    rsvpId: string;
    eventTitle: string;
    shotAt?: Date | string | null;
  }[];
}) {
  if (shots.length === 0)
    return (
      <p className="font-quote italic text-smoke">
        no shots yet. check in, take your one shot, and it lands here.
      </p>
    );

  return (
    <div>
      <p className="mb-3 font-quote text-sm italic text-smoke">
        your film roll. each frame is one night. people only see the nights they
        went to too <span className="text-ink">✶</span>
      </p>
      <div className="flex flex-wrap items-start gap-4 pt-1">
        {shots.map((s) => (
          <Polaroid
            key={s.rsvpId}
            src={`/api/shot/${s.rsvpId}`}
            caption={s.eventTitle}
            date={s.shotAt}
            size="md"
          />
        ))}
      </div>
    </div>
  );
}
