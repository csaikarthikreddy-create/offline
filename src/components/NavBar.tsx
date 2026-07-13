"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "./Logo";
import SignOutButton from "./SignOutButton";

/** Routes that go full-bleed — no chrome, you're in the moment. */
const HIDE_NAV = [
  /^\/e\/[^/]+\/shot$/,
  /^\/e\/[^/]+\/checkin$/,
  /^\/e\/[^/]+\/door$/,
];

function hideNav(pathname: string) {
  return HIDE_NAV.some((re) => re.test(pathname));
}

/** The bar itself. On the landing the hero is the wordmark, so skip it there. */
export default function NavBar({ name }: { name: string | null }) {
  const pathname = usePathname();
  if (hideNav(pathname)) return null;

  const showWordmark = pathname !== "/";
  return (
    <nav className="sticky top-0 z-40 border-b border-hairline bg-paper/75 backdrop-blur-md">
      <div className="mx-auto flex h-11 w-full max-w-xl items-center justify-between px-5 lg:max-w-6xl lg:px-10">
        {showWordmark ? (
          <Link href="/" aria-label="offline home">
            <Logo />
          </Link>
        ) : (
          <span />
        )}
        {name ? (
          <div className="flex items-center gap-3">
            {pathname !== "/discover" && (
              <Link href="/discover" className="cta-underline font-mono text-xs">
                discover →
              </Link>
            )}
            <Link href="/me" className="cta-underline font-mono text-xs">
              @{name} →
            </Link>
            <SignOutButton label="log out" />
          </div>
        ) : (
          <div className="flex items-center gap-3">
            {pathname !== "/discover" && (
              <Link href="/discover" className="cta-underline font-mono text-xs">
                discover →
              </Link>
            )}
            <Link
              href={`/join${pathname !== "/" ? `?return=${encodeURIComponent(pathname)}` : ""}`}
              className="cta-underline font-mono text-xs"
            >
              join →
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
}
