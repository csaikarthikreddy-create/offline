"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { hideNav } from "@/lib/nav";

/** The three doors: now (agent home), discover, you. Mono lowercase,
 *  active tab wears the pink stamp — you always know where you stand. */
export default function TabBarClient({
  name,
  liveCount,
}: {
  name: string;
  liveCount: number;
}) {
  const pathname = usePathname();
  if (hideNav(pathname)) return null;

  const tabs = [
    {
      href: "/",
      label: "now",
      active: pathname === "/",
      badge: liveCount > 0,
    },
    {
      href: "/discover",
      label: "discover",
      active: pathname.startsWith("/discover"),
      badge: false,
    },
    {
      href: "/me",
      label: `@${name}`,
      active: pathname.startsWith("/me") || pathname.startsWith("/u/"),
      badge: false,
    },
  ];

  return (
    <nav
      aria-label="primary"
      className="sticky bottom-0 z-40 border-t-2 border-ink bg-paper/90 backdrop-blur-md lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto flex w-full max-w-xl items-stretch">
        {tabs.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            aria-current={t.active ? "page" : undefined}
            className="relative flex min-h-12 flex-1 items-center justify-center px-2 py-2"
          >
            <span
              className={`max-w-full truncate px-2.5 py-1 font-mono text-xs lowercase tracking-widest transition-colors ${
                t.active
                  ? "border-2 border-ink bg-pink font-bold text-night shadow-[2px_2px_0_var(--color-ink)]"
                  : "text-smoke"
              }`}
            >
              {t.label}
            </span>
            {t.badge && (
              <span
                className="absolute right-[18%] top-1.5 h-2 w-2 animate-pulse rounded-full bg-pink"
                aria-label="something is live"
              />
            )}
          </Link>
        ))}
      </div>
    </nav>
  );
}
