"use client";

import { useEffect, useRef, useState } from "react";

/** Local WhatsApp simulator — a phone-shaped harness that POSTs real
 *  Cloud-API-shaped payloads at /api/whatsapp and renders the replies.
 *  Lets you demo "host texts the business number, gets the poster link"
 *  before Meta credentials exist. Not linked from the app chrome. */

interface Bubble {
  role: "user" | "agent";
  body: string;
}

const waPayload = (from: string, text: string) => ({
  object: "whatsapp_business_account",
  entry: [
    {
      changes: [
        {
          value: {
            messaging_product: "whatsapp",
            contacts: [{ profile: { name: "sim host" }, wa_id: from }],
            messages: [{ from, type: "text", text: { body: text } }],
          },
        },
      ],
    },
  ],
});

/** turn bare urls into links so the poster link is tappable in the sim */
function Linkified({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/\S+)/g);
  return (
    <>
      {parts.map((p, i) =>
        /^https?:\/\//.test(p) ? (
          <a key={i} href={p} className="underline" target="_blank" rel="noreferrer">
            {p}
          </a>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

export default function WhatsAppSim() {
  const [phone, setPhone] = useState("");
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem("wa-sim-phone");
    const p = saved ?? `1555${Math.floor(1000000 + Math.random() * 8999999)}`;
    localStorage.setItem("wa-sim-phone", p);
    setPhone(p);
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [bubbles]);

  const send = async () => {
    const text = draft.trim();
    if (!text || busy) return;
    setDraft("");
    setBubbles((b) => [...b, { role: "user", body: text }]);
    setBusy(true);
    try {
      const res = await fetch("/api/whatsapp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(waPayload(phone, text)),
      });
      const data = (await res.json()) as { reply?: string };
      setBubbles((b) => [
        ...b,
        { role: "agent", body: data.reply ?? "(no reply)" },
      ]);
    } catch {
      setBubbles((b) => [...b, { role: "agent", body: "(webhook unreachable)" }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    /* fixed + z-50: the sim is a phone-shaped harness, not an app page —
       it covers the app chrome entirely */
    <main className="fixed inset-0 z-50 mx-auto flex w-full max-w-md flex-col bg-[#ECE5DD]">
      {/* wa-style header */}
      <div className="flex items-center gap-3 bg-[#075E54] px-4 py-3 text-white">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#25D366] font-bold">
          o.
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold">offline (business)</p>
          <p className="text-[11px] opacity-80">
            simulator · you are +{phone || "…"}
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        {bubbles.length === 0 && (
          <p className="mx-auto mt-8 max-w-[240px] rounded bg-[#FDF3C7] px-3 py-2 text-center text-xs text-neutral-700 shadow">
            texts here hit the real /api/whatsapp webhook. try: &quot;rooftop
            dinner friday 7pm at my place, 12 people&quot;
          </p>
        )}
        <div className="flex flex-col gap-2">
          {bubbles.map((b, i) => (
            <div
              key={i}
              className={`max-w-[80%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm shadow ${
                b.role === "user"
                  ? "self-end rounded-br-none bg-[#DCF8C6]"
                  : "self-start rounded-bl-none bg-white"
              }`}
            >
              <Linkified text={b.body} />
            </div>
          ))}
          {busy && (
            <div className="self-start rounded-lg rounded-bl-none bg-white px-3 py-2 text-sm shadow">
              <span className="animate-pulse">typing…</span>
            </div>
          )}
        </div>
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
        className="flex items-center gap-2 bg-[#F0F0F0] px-3 py-2"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="message"
          className="min-w-0 flex-1 rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm outline-none focus:border-[#25D366]"
        />
        <button
          type="submit"
          disabled={busy || !draft.trim()}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#25D366] font-bold text-white disabled:opacity-50"
          aria-label="send"
        >
          →
        </button>
      </form>
    </main>
  );
}
