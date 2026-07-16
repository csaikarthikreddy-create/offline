"use client";

import { useEffect, useState } from "react";
import {
  savePushSubscriptionAction,
  dropPushSubscriptionAction,
} from "@/app/actions";

/** Opt into web push — the re-engagement channel that needs no native app.
 *  Dark until VAPID keys are configured (the button hides itself), mirroring
 *  how the rest of the app degrades without credentials. */

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

/** base64url → Uint8Array, the form PushManager wants for the app server key */
function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const b64 = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(b64);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

type State = "unsupported" | "off" | "on" | "busy";

export default function PushToggle() {
  const [state, setState] = useState<State>("off");

  useEffect(() => {
    if (
      !VAPID ||
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window)
    ) {
      setState("unsupported");
      return;
    }
    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => setState(sub ? "on" : "off"))
      .catch(() => setState("off"));
  }, []);

  // hidden entirely when push can't work here — no dead affordance
  if (state === "unsupported" || !VAPID) return null;

  const enable = async () => {
    setState("busy");
    try {
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setState("off");
        return;
      }
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID),
      });
      const json = sub.toJSON() as {
        endpoint: string;
        keys: { p256dh: string; auth: string };
      };
      await savePushSubscriptionAction({
        endpoint: json.endpoint,
        keys: json.keys,
      });
      setState("on");
    } catch {
      setState("off");
    }
  };

  const disable = async () => {
    setState("busy");
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await dropPushSubscriptionAction(sub.endpoint);
        await sub.unsubscribe();
      }
    } catch {
      /* ignore */
    }
    setState("off");
  };

  return (
    <button
      onClick={state === "on" ? disable : enable}
      disabled={state === "busy"}
      className="flex w-full items-center justify-between gap-3 border-2 border-ink/40 px-3 py-2 font-mono text-xs tracking-wide text-smoke transition-colors hover:border-ink hover:text-ink disabled:opacity-60"
    >
      <span>{state === "on" ? "push: on ✶ nudges when it matters" : "turn on push nudges"}</span>
      <span
        aria-hidden
        className={`inline-block h-3 w-6 shrink-0 border border-ink ${
          state === "on" ? "bg-leaf" : "bg-paper"
        }`}
      />
    </button>
  );
}
