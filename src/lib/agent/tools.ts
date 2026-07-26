import { z } from "zod";
import * as svc from "@/lib/services";
import { db } from "@/lib/db";
import { wallClockToUtc } from "@/lib/timezone";

/** The typed tool registry — the agent-facing surface of the product.
 *  Each tool is {name, description, schema, execute}: the definition doubles
 *  as documentation, the Zod schema becomes the Anthropic tool JSON schema,
 *  and execute() calls the same service function the human UI calls.
 *  Adding a feature for the agent = appending one entry here. */

export interface ToolCtx {
  userId: string;
  /** the host's IANA zone — the wall-clock the agent emits is interpreted
   *  here so the stored instant is correct. Defaults to DEFAULT_TZ upstream. */
  timezone?: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface AgentTool<S extends z.ZodObject<any> = z.ZodObject<any>> {
  name: string;
  description: string;
  schema: S;
  execute: (ctx: ToolCtx, input: z.infer<S>) => Promise<unknown>;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const tool = <S extends z.ZodObject<any>>(t: AgentTool<S>) => t;

/** Absolute when the public origin is known — chat channels (whatsapp) need
 *  real links, and models must never be left to invent a domain. */
const eventUrl = (slug: string) => {
  const base = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ?? "";
  if (!base) return `/e/${slug}`;
  return /^https?:\/\//i.test(base) ? `${base}/e/${slug}` : `https://${base}/e/${slug}`;
};

export const TOOLS = [
  tool({
    name: "create_event",
    description:
      "Create an event and generate its poster page. Call once you know title, start time, address, and rough capacity. Returns the shareable link, the door secret code, and the chosen style pack. The host runs the door and does not take a guest spot. NAMING: keep the host's subject recognizable, just punch it up lightly with a cute/funny synonym or short twist — 'game night' → 'game night, high stakes', 'friday drinks' → 'friday wind-down', 'world cup party' → 'world cup watch party'. Small glow-up, NOT a rewrite: the host must still recognize their event at a glance. Lowercase, 2-4 words, no hashtags/emoji in the title. If the host already named it well, keep theirs.",
    schema: z.object({
      title: z
        .string()
        .describe(
          "short lowercase event name — the host's subject, lightly punched up (see NAMING), never a full rewrite. e.g. 'rooftop sundowner', 'game night, high stakes'",
        ),
      starts_at: z
        .string()
        .describe("ISO 8601 local datetime, e.g. 2026-07-12T18:00:00"),
      address: z.string().describe("street address or meeting spot"),
      capacity: z.number().int().describe("max spots, e.g. 40"),
      byob: z.boolean().optional(),
      style_pack: z
        .enum(["riso", "gigflyer", "program70s"])
        .optional()
        .describe("poster art style; omit to auto-pick from the title"),
      vibe_words: z
        .string()
        .optional()
        .describe(
          "2-4 comma-separated vibe words for the poster art. For activity plans (sports, runs, food runs, road trips, study sessions) lead with ONE matching glyph/emoji so the poster hints at the activity, e.g. '🎾 doubles, golden hour' or '🥟 steamy, loud, gold'",
        ),
      fine_print: z
        .string()
        .optional()
        .describe("one dry-humor fine-print line; omit for a house joke"),
      source_text: z
        .string()
        .optional()
        .describe(
          "the host's original description, verbatim — the invite's design (palette, mood, layout) is extracted from it",
        ),
      category: z
        .enum(["parties", "birthdays", "workshops", "yoga", "sports", "more"])
        .optional()
        .describe(
          "browse category the event files under; omit to auto-classify from the description",
        ),
      visibility: z
        .enum(["open", "unlisted", "private"])
        .optional()
        .describe(
          "open = publicly listed under its category (default). private = never listed, guests need the host's invite link. Use private when the host says private, invite-only, or just us.",
        ),
    }),
    execute: async (ctx, input) => {
      const event = await svc.createEvent(ctx.userId, {
        title: input.title,
        startsAt: wallClockToUtc(input.starts_at, ctx.timezone),
        timezone: ctx.timezone,
        address: input.address,
        capacity: input.capacity,
        byob: input.byob,
        stylePack: input.style_pack,
        vibe: input.vibe_words,
        finePrint: input.fine_print,
        sourceText: input.source_text,
        category: input.category,
        visibility: input.visibility as svc.Visibility | undefined,
      });
      return {
        slug: event.slug,
        url: eventUrl(event.slug),
        secretCode: event.secretCode,
        stylePack: event.stylePack,
        startsAt: event.startsAt,
      };
    },
  }),

  tool({
    name: "restyle_event",
    description:
      "Restyle a poster the host owns ('make it beachier', 'more chaotic'). Pass shuffle:true to re-roll the whole look, or set specific knobs. Ink hexes must be fresh gen-z/y2k colors that read on light paper (hot pink, tangerine, butter, acid green, aqua, cobalt, grape, cherry, bubblegum, lilac territory — never muddy or corporate).",
    schema: z.object({
      slug: z.string(),
      shuffle: z.boolean().optional().describe("true = re-roll everything at once"),
      accent: z.string().optional().describe("primary ink, #RRGGBB"),
      accent_b: z.string().optional().describe("second ink, #RRGGBB"),
      paper_tint: z
        .enum(["paper", "butter", "blush", "mint", "lilac", "sky", "peach", "pistachio"])
        .optional(),
      title_font: z
        .enum(["dela", "bungeeShade", "rubikMono", "unbounded", "shrikhand", "titan", "bungee", "glitch"])
        .optional(),
      text_effect: z.enum(["pop", "glow", "outline", "riso3d", "marker"]).optional(),
      flair: z.enum(["auto", "rays", "checker", "halftone", "scallop", "grid", "none"]).optional(),
      poster_mode: z
        .enum(["classic", "collage", "type", "gradient", "ticket", "starburst", "doodle", "editorial", "win95", "viewfinder", "silhouette", "handwritten", "receipt", "discoRed", "club", "brunchBlue", "newspaperCocktail", "discoCup", "playingCard", "hotline", "cakeSketch", "pizzaSketch", "picnic", "varsity", "groovy", "magazine", "coquette", "painted"])
        .optional()
        .describe(
          "whole-sheet composition. classic = drawn flyer (default). collage = chaotic torn-paper scrapbook (pick for 'messy', 'chaotic', 'crafty', 'kickback', 'house party'). type = one giant headline, no art (pick for 'minimal', 'clean', 'just text', 'confident').",
        ),
    }),
    execute: async (ctx, input) => {
      const updated = input.shuffle
        ? await svc.shuffleEventLook(ctx.userId, input.slug)
        : await svc.restyleEvent(ctx.userId, input.slug, {
            accent: input.accent,
            accentB: input.accent_b,
            paperTint: input.paper_tint,
            titleFont: input.title_font,
            textEffect: input.text_effect,
            flair: input.flair,
            posterMode: input.poster_mode,
          });
      return { slug: updated.slug, url: eventUrl(updated.slug), restyled: true };
    },
  }),

  tool({
    name: "get_event",
    description:
      "Fetch one event's full state by slug: details, spot counter, lineup of RSVPs with statuses, check-in and reveal state. Use before answering any question about a specific event.",
    schema: z.object({ slug: z.string() }),
    execute: async (_ctx, { slug }) => {
      const e = await svc.getEventBySlug(slug);
      if (!e) return { error: "no such event" };
      const guests = e.rsvps.filter((r) => r.userId !== e.hostId);
      const inCount = guests.filter((r) => r.status === "in").length;
      return {
        title: e.title,
        startsAt: e.startsAt,
        address: e.address,
        capacity: e.capacity,
        spotsTaken: inCount,
        spotsLeft: e.capacity - inCount,
        revealed: !!e.revealedAt,
        lineup: guests.map((r) => ({
          name: r.user.name,
          guestNumber: r.guestNumber,
          status: r.status,
          checkedIn: !!r.checkedInAt,
          tookShot: !!r.shotData,
        })),
      };
    },
  }),

  tool({
    name: "list_my_events",
    description:
      "List the current user's events (hosting or attending), newest first. Use to answer 'what's coming up' or to find a slug.",
    schema: z.object({}),
    execute: async (ctx) => {
      const events = await svc.myEvents(ctx.userId);
      return events.map((e) => ({
        slug: e.slug,
        url: eventUrl(e.slug),
        title: e.title,
        startsAt: e.startsAt,
        hosting: e.hostId === ctx.userId,
        in: e.rsvps.filter((r) => r.status === "in" && r.userId !== e.hostId)
          .length,
        capacity: e.capacity,
        revealed: !!e.revealedAt,
      }));
    },
  }),

  tool({
    name: "update_event",
    description:
      "Update an event you host: title, address, capacity, start time, vibe words, fine print, or style pack. Only the host can do this.",
    schema: z.object({
      slug: z.string(),
      title: z.string().optional(),
      address: z.string().optional(),
      capacity: z.number().int().optional(),
      starts_at: z.string().optional(),
      vibe_words: z.string().optional(),
      fine_print: z.string().optional(),
      style_pack: z.enum(["riso", "gigflyer", "program70s"]).optional(),
    }),
    execute: async (ctx, input) => {
      const e = await svc.updateEvent(ctx.userId, input.slug, {
        title: input.title,
        address: input.address,
        capacity: input.capacity,
        startsAt: input.starts_at
          ? wallClockToUtc(input.starts_at, ctx.timezone)
          : undefined,
        vibe: input.vibe_words,
        finePrint: input.fine_print,
        stylePack: input.style_pack,
      });
      return { ok: true, slug: e.slug };
    },
  }),

  tool({
    name: "rsvp_to_event",
    description:
      "RSVP the current user to an event: 'in' (takes a spot), 'manifesting' (soft yes), or 'not_perceived' (a stylish no).",
    schema: z.object({
      slug: z.string(),
      status: z.enum(["in", "manifesting", "not_perceived"]),
    }),
    execute: async (ctx, { slug, status }) => {
      const r = await svc.rsvp(slug, ctx.userId, status);
      return { ok: true, guestNumber: r.guestNumber, status: r.status };
    },
  }),

  tool({
    name: "send_group_message",
    description:
      "Post a message to an event's group chat as the agent. Use for announcements or when the host asks you to tell the group something.",
    schema: z.object({ slug: z.string(), body: z.string().max(500) }),
    execute: async (_ctx, { slug, body }) => {
      await svc.sendMessage(slug, null, body, "system");
      return { ok: true };
    },
  }),

  tool({
    name: "send_day_of_reminder",
    description:
      "Send the day-of 'still in? tap yes.' reminder to an event's group chat. Normally the scheduler does this automatically; call only when the host asks for it now.",
    schema: z.object({ slug: z.string() }),
    execute: async (_ctx, { slug }) => {
      await svc.sendDayOfReminder(slug);
      return { ok: true };
    },
  }),

  tool({
    name: "publish_reveal",
    description:
      "Develop the One Shots into the album early (before the scheduled 12-hour reveal). Host-only escape hatch — normally the scheduler reveals 12 hours after the event starts.",
    schema: z.object({ slug: z.string() }),
    execute: async (ctx, { slug }) => {
      const e = await svc.getEventBySlug(slug);
      if (!e) return { error: "no such event" };
      if (e.hostId !== ctx.userId) return { error: "only the host can reveal early" };
      await svc.publishReveal(slug, true);
      return { ok: true, url: `${eventUrl(slug)}/reveal` };
    },
  }),

  tool({
    name: "get_my_activity",
    description:
      "The current user's recent activity from the domain-event log (rsvps, check-ins, shots, taps across all events). Use for 'based on your last few events…' style context.",
    schema: z.object({}),
    execute: async (ctx) => {
      const rows = await svc.recentActivity(ctx.userId);
      return rows.map((r) => ({ verb: r.verb, at: r.at, eventId: r.eventId }));
    },
  }),
] as const;

export type AnyTool = (typeof TOOLS)[number];

export async function executeTool(ctx: ToolCtx, name: string, input: unknown) {
  const t = TOOLS.find((t) => t.name === name);
  if (!t) throw new Error(`unknown tool ${name}`);
  const parsed = t.schema.parse(input);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return t.execute(ctx, parsed as any);
}

/** Sanity check the registry is queryable by the DB (used in dev). */
export async function toolCount() {
  await db.$queryRaw`SELECT 1`;
  return TOOLS.length;
}
