import Link from "next/link";
import Logo from "./Logo";
import Mission from "./Mission";
import Poster from "./Poster";
import EventTint from "./EventTint";
import { Star } from "./SectionLabel";

/** The cold-visitor landing: the pitch, short — and the product itself,
 *  a real poster, doing the talking. Signed-in users get the agent home. */
export default function Landing() {
  // the demo night — a real Poster render, same component the app ships
  const demoStart = new Date(Date.now() + 6 * 86400000);

  return (
    <main className="relative flex-1">
      <EventTint accent="#5aa9e6" accentB="#ff8a5c" />
      <div className="relative mx-auto flex w-full max-w-xl flex-col gap-10 px-5 py-14 lg:max-w-6xl lg:px-10">
        <div className="flex flex-col gap-10 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:items-center lg:gap-16">
          {/* hero */}
          <header className="flex flex-col gap-5">
            <div className="text-ink">
              <Logo size="hero" />
            </div>
            <p className="font-quote text-xl italic text-smoke">
              text one sentence. get a party. phones down at the door ✶ the
              night develops in the morning.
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

          {/* the pitch is the product — one real poster, mid-shuffle */}
          <div className="relative mx-auto w-full max-w-sm lg:max-w-none">
            <div className="rotate-2 border-2 border-ink shadow-[7px_7px_0_var(--color-butter)] transition-transform hover:rotate-1">
              <Poster
                title="dumplings at dusk"
                startsAt={demoStart}
                stylePack="tape"
                vibe="steamy, loud, gold"
                address="hill district, pittsburgh"
                spotsLeft={3}
                capacity={24}
                byob
                palette={{ accent: "#5aa9e6", accentB: "#ff8a5c" }}
                titleFont="shrikhand"
                textEffect="riso3d"
                paperTint="peach"
                flair="rays"
              />
            </div>
            <p className="mt-4 text-center font-mono text-[10px] tracking-[0.3em] text-smoke">
              ✶ a real invite ✶ one sentence made this
            </p>
          </div>
        </div>

        <Mission />

        {/* the loop, one card */}
        <section className="border-2 border-ink bg-paper/70 p-5 backdrop-blur-[2px] lg:grid lg:grid-cols-3 lg:gap-8 lg:p-7">
          <ol className="contents">
            <li className="mb-4 flex items-baseline gap-3 lg:mb-0">
              <span className="bg-butter px-1.5 font-mono text-[10px] font-bold tracking-widest">
                01
              </span>
              <p className="text-base">
                <span className="font-bold">the page is the poster.</span>{" "}
                <span className="text-smoke">
                  one sentence in, poster-grade invite out ✶ rsvp built in.
                </span>
              </p>
            </li>
            <li className="mb-4 flex items-baseline gap-3 lg:mb-0">
              <span className="bg-butter px-1.5 font-mono text-[10px] font-bold tracking-widest">
                02
              </span>
              <p className="text-base">
                <span className="font-bold">one shot at the door.</span>{" "}
                <span className="text-smoke">
                  the qr unlocks exactly one capture. no retakes, no gallery.
                </span>
              </p>
            </li>
            <li className="flex items-baseline gap-3">
              <span className="bg-butter px-1.5 font-mono text-[10px] font-bold tracking-widest">
                03
              </span>
              <p className="text-base">
                <span className="font-bold">8am: the reveal.</span>{" "}
                <span className="text-smoke">
                  everyone&apos;s shots develop at once. grainy, stamped, real.
                </span>
              </p>
            </li>
          </ol>
        </section>

        <footer className="border-t-2 border-ink pt-4">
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
