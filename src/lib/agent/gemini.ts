import { z } from "zod";
import { executeTool, TOOLS, type ToolCtx } from "./tools";

/** Gemini path for the agent brain — the same typed tool registry, driven
 *  through Gemini's function calling (REST, zero new deps). The Zod schemas
 *  become functionDeclarations; the loop mirrors the Claude tool runner:
 *  model calls tools until it has an answer. */

const MODEL = process.env.GEMINI_AGENT_MODEL ?? "gemini-flash-latest";
const MAX_TURNS = 6;

/** Gemini's schema dialect is a strict OpenAPI subset — keep only the keys
 *  it understands (z.toJSONSchema emits $schema/additionalProperties/pattern
 *  which it rejects). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function sanitizeSchema(node: any): any {
  if (Array.isArray(node)) return node.map(sanitizeSchema);
  if (node === null || typeof node !== "object") return node;
  const keep = ["type", "description", "enum", "items", "properties", "required", "nullable"];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const out: any = {};
  for (const k of keep) {
    if (k in node) {
      out[k] =
        k === "properties"
          ? Object.fromEntries(
              Object.entries(node[k]).map(([name, sub]) => [name, sanitizeSchema(sub)]),
            )
          : sanitizeSchema(node[k]);
    }
  }
  return out;
}

interface Part {
  text?: string;
  functionCall?: { name: string; args?: Record<string, unknown> };
  functionResponse?: { name: string; response: Record<string, unknown> };
  thoughtSignature?: string;
}
interface Content {
  role: "user" | "model";
  parts: Part[];
}

export async function runWithGemini(
  ctx: ToolCtx,
  systemPrompt: string,
  history: { role: "user" | "agent"; body: string }[],
): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("no GEMINI_API_KEY");

  const functionDeclarations = TOOLS.map((t) => ({
    name: t.name,
    description: t.description,
    parameters: sanitizeSchema(z.toJSONSchema(t.schema)),
  }));

  // gemini wants strictly alternating roles — merge consecutive same-role turns
  const contents: Content[] = [];
  for (const t of history) {
    const role = t.role === "agent" ? "model" : "user";
    const last = contents[contents.length - 1];
    if (last?.role === role) last.parts.push({ text: t.body });
    else contents.push({ role, parts: [{ text: t.body }] });
  }

  // chat latency matters more than deep reasoning here — ask for low thinking,
  // and drop the knob if this model version rejects it
  let thinkingSupported = true;
  // free-tier flash gets 503 "high demand" spikes — fail over to lite
  const models = [MODEL, "gemini-flash-lite-latest"];

  const call = async (model: string, withThinking: boolean) =>
    fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          tools: [{ functionDeclarations }],
          ...(withThinking
            ? { generationConfig: { thinkingConfig: { thinkingLevel: "low" } } }
            : {}),
        }),
        signal: AbortSignal.timeout(45000),
      },
    );

  const callResilient = async (): Promise<Response> => {
    let lastErr: unknown = null;
    for (const model of models) {
      let res: Response;
      try {
        res = await call(model, thinkingSupported);
        if (res.status === 400 && thinkingSupported) {
          thinkingSupported = false;
          res = await call(model, false);
        }
      } catch (err) {
        lastErr = err; // timeout / network — try the next model
        continue;
      }
      if (res.status === 503 || res.status === 429) {
        lastErr = new Error(`gemini ${res.status} on ${model}`);
        continue;
      }
      return res;
    }
    throw lastErr ?? new Error("gemini: all models unavailable");
  };

  for (let turn = 0; turn < MAX_TURNS; turn++) {
    const res = await callResilient();
    if (!res.ok) throw new Error(`gemini ${res.status}: ${await res.text()}`);

    const body = (await res.json()) as {
      candidates?: { content?: { parts?: Part[] } }[];
    };
    const parts = body.candidates?.[0]?.content?.parts ?? [];
    const calls = parts.filter((p) => p.functionCall);

    if (calls.length === 0) {
      const text = parts.map((p) => p.text ?? "").join("").trim();
      return text || "done.";
    }

    // echo the model turn back verbatim (thought signatures must survive),
    // then answer every call in one user turn
    contents.push({ role: "model", parts });
    const responses: Part[] = [];
    for (const c of calls) {
      let result: unknown;
      try {
        result = await executeTool(ctx, c.functionCall!.name, c.functionCall!.args ?? {});
      } catch (err) {
        result = { error: (err as Error).message };
      }
      responses.push({
        functionResponse: { name: c.functionCall!.name, response: { result } },
      });
    }
    contents.push({ role: "user", parts: responses });
  }
  throw new Error("gemini tool loop exceeded max turns");
}
