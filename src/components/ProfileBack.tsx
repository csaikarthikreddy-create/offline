import Link from "next/link";

export default function ProfileBack() {
  return (
    <Link
      href="/me"
      className="mb-8 inline-block font-mono text-xs tracking-wide text-smoke transition-colors hover:text-ink"
    >
      ← profile
    </Link>
  );
}
