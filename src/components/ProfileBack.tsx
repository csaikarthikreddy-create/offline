import Link from "next/link";

export default function ProfileBack() {
  return (
    <Link
      href="/me"
      className="mb-6 inline-flex w-fit items-center gap-1.5 border-2 border-ink bg-paper px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-widest text-ink transition-colors hover:bg-ink hover:text-paper"
    >
      ← profile
    </Link>
  );
}
