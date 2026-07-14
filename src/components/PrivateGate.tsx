"use client";

import IdentityGate from "./IdentityGate";

/** The locked door on a private night. Two moods:
 *  - visitor holds a live key/invite → the only thing between them and the
 *    party is a name. IdentityGate refreshes the page into access (and, for
 *    a personal invite, binds it to the account that just signed in).
 *  - no key, dead key, or someone else's spent invite → shut. no title,
 *    no host, no poster. */
export default function PrivateGate({ canSignIn }: { canSignIn: boolean }) {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm border-2 border-ink bg-paper p-6 shadow-[5px_5px_0_var(--color-ink)]">
        <p className="text-center font-mono text-[10px] tracking-[0.3em] text-smoke">
          ✶ offline
        </p>
        <p
          className="mt-3 text-center text-3xl font-extrabold lowercase tracking-tight"
          style={{ fontFamily: "var(--font-display)" }}
        >
          this night is private
        </p>
        {canSignIn ? (
          <>
            <p className="mt-3 text-center font-quote italic leading-relaxed text-smoke">
              your invite is good — say who you are and you&apos;re in.
            </p>
            <div className="mt-5">
              <IdentityGate cta="that's me — let me in" onIdentified={() => {}} />
            </div>
          </>
        ) : (
          <p className="mt-3 text-center font-quote italic leading-relaxed text-smoke">
            the invite is the key. ask whoever&apos;s bringing you for their link.
          </p>
        )}
      </div>
    </main>
  );
}
