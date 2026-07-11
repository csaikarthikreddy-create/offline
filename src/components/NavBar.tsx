"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "./Logo";
import SignOutButton from "./SignOutButton";

/** The bar itself. On the landing the hero is the wordmark, so skip it there. */
export default function NavBar({ name }: { name: string | null }) {
  const pathname = usePathname();
  const showWordmark = pathname !== "/";
  return (
    <nav className="sticky top-0 z-40 border-b border-hairline bg-paper/90 backdrop-blur-sm">
      <div className="mx-auto flex h-11 w-full max-w-xl items-center justify-between px-5">
        {showWordmark ? (
          <Link href="/" aria-label="offline home">
            <Logo />
          </Link>
        ) : (
          <span />
        )}
        {name ? (
          <div className="flex items-center gap-3">
            <Link href="/me" className="cta-underline font-mono text-xs">
              @{name} →
            </Link>
            <SignOutButton label="log out" />
          </div>
        ) : (
          <Link
            href={`/join${pathname !== "/" ? `?return=${encodeURIComponent(pathname)}` : ""}`}
            className="cta-underline font-mono text-xs"
          >
            join →
          </Link>
        )}
      </div>
    </nav>
  );
}
