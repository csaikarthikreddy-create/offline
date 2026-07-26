import SectionLabel, { EchoTitle } from "@/components/SectionLabel";
import Poster from "@/components/Poster";
import { VIBES, VIBE_IDS } from "@/lib/vibes";

/** The lookbook — every vibe/template in the library rendered as a real
 *  poster with dummy copy. No DB, no events: it's a static gallery, so it
 *  works on prod the moment it deploys and is the one surface to show
 *  "here's everything we can make" while demoing. Add a vibe → it shows up
 *  here automatically (maps over VIBE_IDS). */

// fixed sample date so each drawn poster is identical server + client
const SAMPLE_DATE = new Date("2026-08-15T20:00:00");

export const metadata = { title: "lookbook ✶ offline" };

export default function LookbookPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-5 py-8 lg:max-w-6xl lg:px-10">
      <header>
        <SectionLabel note={`${VIBE_IDS.length} vibes`}>lookbook</SectionLabel>
        <EchoTitle>every template we make</EchoTitle>
        <p className="mt-2 font-quote text-sm italic text-smoke">
          one tap in the app sets the whole poster ✶ this is the whole library
        </p>
      </header>

      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {VIBE_IDS.map((id) => {
          const v = VIBES[id];
          return (
            <li key={id} className="flex flex-col gap-1.5">
              <div className="overflow-hidden border-2 border-ink shadow-[4px_4px_0_var(--color-ink)]">
                <Poster
                  title={v.label}
                  startsAt={SAMPLE_DATE}
                  stylePack=""
                  vibe=""
                  spotsLeft={6}
                  capacity={12}
                  palette={{ accent: v.accent, accentB: v.accentB }}
                  titleFont={v.titleFont}
                  textEffect={v.textEffect}
                  paperTint={v.paperTint}
                  flair={v.flair}
                  posterMode={v.posterMode}
                />
              </div>
              <div className="px-0.5">
                <p className="font-mono text-[11px] font-semibold lowercase">{v.label}</p>
                <p className="font-quote text-[11px] italic text-smoke">{v.hint}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
