/** Why offline exists — present in the room, not on the feed. */
export default function Mission({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <p className="font-quote text-base italic text-smoke">
        our mission: be present — in the room, not on your phone.
      </p>
    );
  }

  return (
    <section className="border-l-4 border-flash py-1 pl-5">
      <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-smoke">
        our mission
      </p>
      <p className="mt-2 font-quote text-xl italic leading-snug text-ink">
        we want people to be present — actually in the room, not on their phones.
      </p>
      <p className="mt-2 text-sm text-smoke">
        offline is the opposite of a feed. one invite, one shot at the door, then
        the morning after. no scrolling through someone else&apos;s night while
        you&apos;re still in yours.
      </p>
    </section>
  );
}
