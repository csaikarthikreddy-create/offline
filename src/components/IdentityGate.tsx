"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import JoinForm from "./JoinForm";
import SignInForm from "./SignInForm";

/** New vs returning — default to sign-in so people don't re-enter everything. */
export default function IdentityGate({
  cta,
  onIdentified,
  defaultTab = "back",
}: {
  cta?: string;
  onIdentified: (name: string) => void;
  defaultTab?: "back" | "new";
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"back" | "new">(defaultTab);

  const done = (name: string) => {
    onIdentified(name);
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex border-2 border-ink">
        <button
          type="button"
          onClick={() => setTab("back")}
          className={`flex-1 px-3 py-2 font-mono text-xs tracking-wide transition-colors ${
            tab === "back"
              ? "bg-ink text-paper"
              : "bg-paper text-smoke hover:text-ink"
          }`}
        >
          back again
        </button>
        <button
          type="button"
          onClick={() => setTab("new")}
          className={`flex-1 border-l-2 border-ink px-3 py-2 font-mono text-xs tracking-wide transition-colors ${
            tab === "new"
              ? "bg-ink text-paper"
              : "bg-paper text-smoke hover:text-ink"
          }`}
        >
          new here
        </button>
      </div>

      {tab === "back" ? (
        <SignInForm cta={cta ?? "continue →"} onSignedIn={done} />
      ) : (
        <JoinForm cta={cta ?? "mint my @ →"} onJoined={done} />
      )}
    </div>
  );
}
