import Link from "next/link";
import Logo from "./Logo";

/** The one look for full-page status moments — 404, a caught error, a dead
 *  end. A centered paper card in the brand voice with the wordmark, a mono
 *  code stamp, one line of dry copy, and the doors back. Student projects
 *  drop users on a blank page or the raw framework overlay here; this makes
 *  the failure feel like part of the product. */
export default function StatusScreen({
  code,
  title,
  line,
  children,
}: {
  /** the stamp, e.g. "404" or "err" */
  code: string;
  title: string;
  line: string;
  /** the actions row — buttons/links */
  children?: React.ReactNode;
}) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-5 py-16 text-center">
      <div className="flex w-full max-w-md flex-col items-center gap-6 border-2 border-ink bg-paper/80 px-6 py-10 shadow-[6px_6px_0_var(--color-ink)] backdrop-blur-[2px]">
        <Logo />
        <span className="border-2 border-ink bg-butter px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-night">
          ✶ {code}
        </span>
        <h1 className="font-display text-3xl font-black lowercase text-ink">
          {title}
        </h1>
        <p className="font-quote text-lg italic text-smoke">{line}</p>
        {children && (
          <div className="mt-1 flex flex-wrap items-center justify-center gap-3">
            {children}
          </div>
        )}
      </div>
    </main>
  );
}

/** The primary door — a stamped ink button. */
export function StatusPrimary({
  href,
  onClick,
  children,
}: {
  href?: string;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  const cls =
    "border-2 border-ink bg-ink px-5 py-2.5 font-mono text-sm text-paper shadow-[4px_4px_0_var(--color-pink)] transition-colors hover:bg-pink hover:text-night";
  return href ? (
    <Link href={href} className={cls}>
      {children}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {children}
    </button>
  );
}

/** The quiet door — an underlined mono link. */
export function StatusLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="cta-underline font-mono text-sm text-smoke hover:text-ink"
    >
      {children}
    </Link>
  );
}
