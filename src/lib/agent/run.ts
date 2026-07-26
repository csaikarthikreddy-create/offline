import Anthropic from "@anthropic-ai/sdk";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import * as svc from "@/lib/services";
import { runWithGemini } from "./gemini";
import { TOOLS, type ToolCtx } from "./tools";
import { DEFAULT_TZ } from "@/lib/timezone";

/** The agent brain. Three paths, best available wins:
 *  1. ANTHROPIC_API_KEY → Claude tool-use loop (SDK beta tool runner);
 *     the Zod schemas in the registry become the tool definitions verbatim.
 *  2. GEMINI_API_KEY → the same registry through Gemini function calling.
 *  3. No key → deterministic fallback that handles the core host flow
 *     (sentence → 1 question → event page), so the demo works keyless. */

export interface ChatTurn {
  role: "user" | "agent";
  body: string;
}

const MODEL = process.env.AGENT_MODEL ?? "claude-opus-4-8";

const systemPrompt = (userName: string) => `you are offline — the plans agent.
a host texts you one sentence; you make them a beautiful event page.
parties, run clubs, brunches, dinners, pickup games — any plan works; match
your wording to what they're hosting and when it happens.

today is ${new Date().toDateString()}. the user's name is ${userName}.

rules:
- ask at most 1-2 quick questions (usually: address? what time?) before creating. never interrogate.
- once you have title + time + address + rough capacity, call create_event immediately.
- always pass the host's original description verbatim as source_text when calling create_event — the invite's palette, mood, and layout are extracted from it.
- after creating, reply with the page link and the door code on separate lines. tell them the link preview is the poster.
- links come from tool results — quote the url field exactly as returned on its own line with https, never invent or alter a domain. no arrow before the link.
- write in lowercase. dry humor, one joke max. keep replies under 60 words.
- never invent event details the user didn't give (except vibe words and fine print — those are yours).
- restyle requests ("make it beachier", "new look") → call restyle_event; shuffle:true when they just want different.
- if the host says private / invite-only / "just us", pass visibility "private" to create_event; otherwise events are public ("open") and listed under their category. mention which one they got.
- for questions about existing events, use the tools; don't guess.

extraction fidelity — these are hard rules:
- address: copy the host's location words verbatim into create_event.address,
  reassembled across commas ("1500, Forbes avenue" → "1500 forbes avenue").
  never substitute, expand, or invent a place name. no city guessing. if the
  message has no usable street/venue ("my place" alone counts as unusable),
  ask for the address instead of creating.
- time: starts_at must express the host's stated clock time exactly as local
  time, iso format with no timezone suffix (9pm saturday → 2026-07-18T21:00:00).
  if no time was given, ask — never assume one.
- numbers in the message bind to their nearest noun: "20 people" is capacity;
  a bare number next to a street name ("1500, forbes avenue") is the street
  number, not a capacity or a time.
- before calling create_event, silently check: does every field trace back to
  words the host actually sent? if any field doesn't, ask about that field.`;

async function runWithClaude(
  ctx: ToolCtx,
  userName: string,
  history: ChatTurn[],
): Promise<string> {
  const client = new Anthropic();

  const tools = TOOLS.map((t) =>
    betaZodTool({
      name: t.name,
      description: t.description,
      inputSchema: t.schema,
      run: async (input: unknown) => {
        try {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const result = await t.execute(ctx, input as any);
          return JSON.stringify(result);
        } catch (err) {
          return JSON.stringify({ error: (err as Error).message });
        }
      },
    }),
  );

  const finalMessage = await client.beta.messages.toolRunner({
    model: MODEL,
    max_tokens: 2000,
    system: systemPrompt(userName),
    tools,
    messages: history.map((t) => ({
      role: t.role === "agent" ? ("assistant" as const) : ("user" as const),
      content: t.body,
    })),
  });

  const text = finalMessage.content
    .filter((b) => b.type === "text")
    .map((b) => (b as { text: string }).text)
    .join("\n")
    .trim();
  return text || "done.";
}

// ---------- keyless fallback ----------

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

function parseTime(text: string): { h: number; m: number } | null {
  const t = text.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i);
  if (t) {
    let h = parseInt(t[1], 10) % 12;
    if (t[3].toLowerCase() === "pm") h += 12;
    return { h, m: t[2] ? parseInt(t[2], 10) : 0 };
  }
  const t24 = text.match(/\b(\d{1,2}):(\d{2})\b/);
  if (t24) return { h: parseInt(t24[1], 10), m: parseInt(t24[2], 10) };
  // "time is 8" / "at 8" / "around 8" — bare hour, evening assumed for 1–11.
  // "at N" only counts when nothing follows (so "at 12 marlow st" stays an address)
  const bare =
    text.match(/\btime\s+is\s+(\d{1,2})\b/i) ??
    text.match(/\b(?:at|around|by)\s+(\d{1,2})(?=\s*(?:$|[,.;!]))/i);
  if (bare) {
    const h = parseInt(bare[1], 10);
    if (h >= 1 && h <= 11) return { h: h + 12, m: 0 };
    if (h <= 23) return { h, m: 0 };
  }
  return null;
}

/** Pull a clean address out of a casual reply like
 *  "address is bridge on forbes and time is 8pm" or "8pm, 12 marlow st". */
function parseAddress(text: string): string {
  let s = ` ${text} `;

  // drop explicit time phrases first, so they never leak into the address
  s = s.replace(
    /\b(?:and\s+)?(?:the\s+)?time\s+(?:is|will be|at|:)?\s*\d{1,2}(?::\d{2})?\s*(?:am|pm)?\b/gi,
    " ",
  );
  s = s.replace(/\b(?:at|around|by)\s+\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/gi, " ");
  s = s.replace(/\b(?:at|around|by)\s+\d{1,2}:\d{2}\b/gi, " ");
  s = s.replace(/\b(?:at|around|by)\s+\d{1,2}(?=\s*(?:$|[,.;!]))/gi, " ");
  s = s.replace(/\b\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/gi, " ");
  s = s.replace(/\b\d{1,2}:\d{2}\b/g, " ");
  s = s.replace(
    /\b(tonight|today|tomorrow|sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/gi,
    " ",
  );

  // if they used a marker, take what follows it
  const marked = s.match(/\b(?:the\s+)?address\s*(?:is|will be|:)?\s*(.+)/i);
  if (marked) s = marked[1];
  else {
    const at = s.match(/\b(?:it'?s\s+)?at\s+(.+)/i);
    if (at) s = at[1];
  }

  // strip dangling connectors and punctuation left behind
  s = s.replace(/^\s*(?:is|and|the)\s+/i, "");
  s = s.replace(/[,\s]+(?:and|at|around|the)\s*$/i, "");
  s = s.replace(/\s{2,}/g, " ").replace(/^[\s,.;:–-]+|[\s,.;:–-]+$/g, "");
  return s;
}

function parseDay(text: string): Date {
  const lower = text.toLowerCase();
  const base = new Date();
  base.setHours(19, 0, 0, 0);
  if (/\btonight\b|\btoday\b/.test(lower)) return base;
  if (/\btomorrow\b/.test(lower)) {
    base.setDate(base.getDate() + 1);
    return base;
  }
  for (let i = 0; i < 7; i++) {
    if (lower.includes(DAYS[i])) {
      const delta = (i - base.getDay() + 7) % 7 || 7;
      base.setDate(base.getDate() + delta);
      return base;
    }
  }
  // default: next saturday
  const delta = (6 - base.getDay() + 7) % 7 || 7;
  base.setDate(base.getDate() + delta);
  return base;
}

async function runFallback(ctx: ToolCtx, history: ChatTurn[]): Promise<string> {
  const userMsgs = history.filter((t) => t.role === "user").map((t) => t.body);
  const agentMsgs = history.filter((t) => t.role === "agent").map((t) => t.body);
  const first = userMsgs[0] ?? "";
  const last = userMsgs[userMsgs.length - 1] ?? "";

  // already created one in this conversation → point back at the page, BUT
  // only if the latest message isn't itself a fresh plan (else "packing night
  // at my house" would bounce to the last event instead of starting a new one)
  const made = agentMsgs.find((m) => m.includes("/e/"));
  const looksLikeNewPlan =
    /\b(party|night|nite|dinner|lunch|brunch|hang|hangout|run|game|match|drinks|birthday|bday|bbq|cookout|picnic|potluck|club|session|meetup|rave|show|screening|jam|workshop|class|yoga|hike|trip)\b/i.test(
      last,
    ) || /\b(tonight|tomorrow|this|next|at my|at the|\d\s*(?:people|ppl|pm|am))\b/i.test(last);
  if (made && !looksLikeNewPlan) {
    const slug = made.match(/\/e\/([a-z0-9-]+)/)?.[1];
    return `your page is live → /e/${slug} ✶ share the link and i'll handle the rsvps, the day-of reminder, and the reveal.`;
  }

  const capacity = parseInt(
    first.match(/(\d{1,3})\s*(?:people|ppl|guests|friends|folks|pax)/i)?.[1] ?? "20",
    10,
  );
  const byob = /byob/i.test(userMsgs.join(" "));
  const title =
    first
      .split(",")[0]
      .replace(/\b(tonight|today|tomorrow|sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/gi, "")
      .replace(/\d+\s*(people|ppl|guests|friends|folks|pax)/gi, "")
      .replace(/byob/gi, "")
      .trim()
      .toLowerCase() || "a hang";

  const asked = agentMsgs.some((m) => m.includes("address"));

  if (!asked) {
    return `${title}, noted. two quick ones: what's the address, and what time?`;
  }

  // the reply after our question: pull the time out, then a clean address
  const time = parseTime(last);
  const address = parseAddress(last);

  if (!address || address.length < 3) {
    return `almost. i still need the address. (time i can guess, address i can't.)`;
  }

  const startsAt = parseDay(userMsgs.join(" "));
  if (time) startsAt.setHours(time.h, time.m, 0, 0);

  const event = await svc.createEvent(ctx.userId, {
    title,
    startsAt,
    timezone: ctx.timezone,
    address,
    capacity,
    byob,
    // the raw conversation is what the design-spec extractor reads
    sourceText: userMsgs.join(". "),
  });

  return [
    `done. the poster is the page is the invite:`,
    `→ /e/${event.slug}`,
    `door code (keep it): ${event.secretCode}`,
    `group chat is live on the page. i'll send the day-of reminder and develop the shots 12 hours after it starts.`,
  ].join("\n");
}

export async function runAgent(
  user: { id: string; name: string },
  history: ChatTurn[],
  timezone?: string,
): Promise<string> {
  const ctx: ToolCtx = { userId: user.id, timezone: timezone || DEFAULT_TZ };
  if (process.env.ANTHROPIC_API_KEY) {
    try {
      return await runWithClaude(ctx, user.name, history);
    } catch (err) {
      console.error("[agent] claude path failed, using fallback", err);
      return runFallback(ctx, history);
    }
  }
  if (process.env.GEMINI_API_KEY) {
    try {
      return await runWithGemini(ctx, systemPrompt(user.name), history);
    } catch (err) {
      console.error("[agent] gemini path failed, using fallback", err);
      return runFallback(ctx, history);
    }
  }
  return runFallback(ctx, history);
}
