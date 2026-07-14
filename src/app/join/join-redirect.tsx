"use client";

import { useRouter } from "next/navigation";
import IdentityGate from "@/components/IdentityGate";

export default function JoinRedirect({
  returnTo,
  forceNew,
}: {
  returnTo?: string;
  forceNew?: boolean;
}) {
  const router = useRouter();

  return (
    <IdentityGate
      defaultTab={forceNew ? "new" : "back"}
      onIdentified={() => {
        router.push(returnTo?.startsWith("/") ? returnTo : "/");
        router.refresh();
      }}
    />
  );
}
