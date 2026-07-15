"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "./Logo";
import { hideNav } from "@/lib/nav";

/** The top bar. Members navigate with the bottom tabs on phones, so up
 *  here it's just the wordmark (plus the links on laptop, where there are
 *  no tabs). Log out lives on /me — it doesn't deserve permanent chrome.
 *  On the landing the hero is the wordmark, so skip it there. */
export default function NavBar({ name }: { name: string | null }) {
  const pathname = usePathname();
  if (hideNav(pathname)) return null;

  const showWordmark = pathname !== "/";
  // members on the home page: the page shows its own logo and the tabs
  // handle travel — an empty sticky strip is just lost pixels on a phone
  const barHidden = name && pathname === "/" ? "hidden lg:block" : "";
  return (
    <nav
      className={`sticky top-0 z-40 border-b border-hairline bg-paper/75 backdrop-blur-md ${barHidden}`}
    >
      <div className="mx-auto flex h-11 w-full max-w-xl items-center justify-between px-5 lg:max-w-6xl lg:px-10">
        {showWordmark ? (
          <Link href="/" aria-label="offline home">
            <Logo />
          </Link>
        ) : (
          <span />
        )}
        {name ? (
          <div className="hidden items-center gap-3 lg:flex">
            {pathname !== "/discover" && (
              <Link href="/discover" className="cta-underline font-mono text-xs">
                discover →
              </Link>
            )}
            <Link href="/me" className="cta-underline font-mono text-xs">
              @{name} →
            </Link>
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
