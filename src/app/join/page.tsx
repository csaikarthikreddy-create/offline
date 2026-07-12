import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/session";
import JoinRedirect from "./join-redirect";
import JoinSignOut from "./join-sign-out";

export const dynamic = "force-dynamic";

/** Sign in (phone only) or mint a new @ (name + phone). */
export default async function JoinPage({
  searchParams,
}: {
  searchParams: Promise<{ return?: string; new?: string }>;
}) {
  const user = await getUser();
  const { return: returnTo, new: forceNew } = await searchParams;

  if (user && !forceNew) {
    const dest = returnTo?.startsWith("/") ? returnTo : "/";
    redirect(dest);
  }

  if (user && forceNew) {
    return (
      <main className="mx-auto flex flex-1 w-full max-w-xl flex-col gap-6 px-5 py-10">
        <div>
          <p className="font-mono text-[10px] tracking-[0.3em] text-smoke">
            <span className="text-ink">✶</span> already in
          </p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight">
            @{user.name}
          </h1>
          <p className="mt-2 font-quote italic text-smoke">
            you&apos;re signed in on this device. not you? sign out and mint
            fresh.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 font-mono text-sm">
          <Link
            href={returnTo?.startsWith("/") ? returnTo : "/"}
            className="border-2 border-ink bg-ink px-4 py-2 text-paper hover:bg-vermilion hover:border-vermilion"
          >
            continue →
          </Link>
          <Link href="/me" className="cta-underline py-2">
            your profile
          </Link>
          <JoinSignOut />
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex flex-1 w-full max-w-xl flex-col gap-8 px-5 py-10">
      <header>
        <p className="font-mono text-[10px] tracking-[0.3em] text-smoke">
          <span className="text-ink">✶</span> who are you
        </p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight">
          {forceNew ? "mint a new @" : "join offline"}
        </h1>
        <p className="mt-2 font-quote italic text-smoke">
          back again? just your number. new? pick a short @ once — we keep you
          signed in.
        </p>
        <p className="mt-2 font-mono text-[10px] text-smoke">
          first time? use <span className="text-ink">new here</span>. the
          placeholder number isn&apos;t a real account.
        </p>
      </header>

      <JoinRedirect returnTo={returnTo} forceNew={!!forceNew} />
    </main>
  );
}
