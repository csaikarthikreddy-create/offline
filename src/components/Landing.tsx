import Link from "next/link";
import VaporWordmark from "./VaporWordmark";
import { Star } from "./SectionLabel";
import { GradientBackground } from "./ui/cotton-bubblegum-lilac";

/** The cold-visitor landing: the pitch, in poster type.
 *  One signature moment (the wordmark vaporising) — everything else static,
 *  humor in the words, per the design law. Signed-in users never see this;
 *  they get the agent home. */
export default function Landing() {
  return (
    <main className="relative flex-1">
      {/* Cotton Bubblegum Lilac (serafim, 21st.dev) behind everything */}
      <GradientBackground className="fixed inset-0" />
      <div className="relative mx-auto flex w-full max-w-xl flex-col gap-14 px-5 py-12">
      {/* hero */}
      <header className="flex flex-col gap-5">
        <VaporWordmark />
        <p className="font-quote text-xl italic text-smoke">
          text one sentence. get a party. phones down at the door —
          the night develops in the morning.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <Link
            href="/join"
            className="border-4 border-ink bg-ink px-6 py-4 text-lg font-bold text-paper transition-colors hover:border-flash hover:bg-flash"
          >
            text me your party →
          </Link>
          <Link
            href="/discover"
            className="cta-underline font-mono text-sm text-smoke"
          >
            see what&apos;s on
          </Link>
        </div>
      </header>

      {/* the loop, in three beats */}
      <section className="flex flex-col gap-6">
        <div className="border-2 border-ink bg-paper/70 p-5 backdrop-blur-[2px]">
          <p className="font-mono text-[10px] tracking-[0.3em] text-smoke">
            01 <Star /> the page is the poster
          </p>
          <p className="mt-2 text-lg font-bold">
            one sentence in, one beautiful page out.
          </p>
          <p className="mt-1 text-sm text-smoke">
            the agent asks two questions max, then generates poster-grade art
            with the rsvp built in. the link preview is the invite. no app, no
            signup wall, no forms.
          </p>
        </div>

        <div className="border-2 border-ink bg-paper/70 p-5 backdrop-blur-[2px]">
          <p className="font-mono text-[10px] tracking-[0.3em] text-smoke">
            02 <Star /> one shot at the door
          </p>
          <p className="mt-2 text-lg font-bold">
            exactly one camera capture, all night.
          </p>
          <p className="mt-1 text-sm text-smoke">
            the door qr unlocks it. no retakes, no gallery, can&apos;t see it
            till morning. phones go down; the night stays in the room. show up =
            your shot. flake = blank roll.
          </p>
        </div>

        <div className="border-2 border-ink bg-paper/70 p-5 backdrop-blur-[2px]">
          <p className="font-mono text-[10px] tracking-[0.3em] text-smoke">
            03 <Star /> the reveal
          </p>
          <p className="mt-2 text-lg font-bold">
            8am: everyone&apos;s shots develop at once.
          </p>
          <p className="mt-1 text-sm text-smoke">
            grainy, film-stamped, real. from the album, tap people — network /
            crush / bff. double-blind: nothing is shared unless you both tap
            and you both say yes.
          </p>
        </div>
      </section>

      {/* rsvp culture, the flex */}
      <section className="border-y-2 border-ink py-5">
        <p className="text-center font-mono text-sm">
          rsvp = <span className="font-bold">i&apos;m in</span> ·{" "}
          <span className="text-smoke">manifesting</span> ·{" "}
          <span className="text-smoke">do not perceive me</span>
        </p>
        <p className="mt-2 text-center font-quote italic text-smoke">
          you get № 007/40 and a scratch-off address. yes, it&apos;s screenshot
          bait.
        </p>
      </section>

      <footer className="pb-2">
        <p className="text-center font-mono text-[10px] tracking-widest text-smoke">
          one page <Star className="text-smoke" /> one shot{" "}
          <Star className="text-smoke" /> no feed{" "}
          <Star className="text-smoke" /> no guilt
        </p>
      </footer>
      </div>
    </main>
  );
}
