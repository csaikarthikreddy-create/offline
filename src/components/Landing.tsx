import Link from "next/link";
import Logo from "./Logo";
import { Star } from "./SectionLabel";

/** The cold-visitor landing: the pitch, short.
 *  Same lockup as everywhere else in the app — no separate hero brand.
 *  Signed-in users never see this; they get the agent home. */
export default function Landing() {
  return (
    <main className="relative flex-1">
      <div className="relative mx-auto flex w-full max-w-xl flex-col gap-10 px-5 py-14">
        {/* hero */}
        <header className="flex flex-col gap-5">
          <div className="text-ink">
            <Logo size="hero" />
          </div>
          <p className="font-quote text-xl italic text-smoke">
            text one sentence. get a party. phones down at the door — the night
            develops in the morning.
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

        {/* the loop, one card */}
        <section className="border-2 border-ink bg-paper/70 p-5 backdrop-blur-[2px]">
          <ol className="flex flex-col gap-4">
            <li className="flex items-baseline gap-3">
              <span className="bg-butter px-1.5 font-mono text-[10px] font-bold tracking-widest">
                01
              </span>
              <p className="text-base">
                <span className="font-bold">the page is the poster.</span>{" "}
                <span className="text-smoke">
                  one sentence in, poster-grade invite out — rsvp built in.
                </span>
              </p>
            </li>
            <li className="flex items-baseline gap-3">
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
