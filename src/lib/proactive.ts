import { db } from "./db";
import { emit } from "./events";
import { eventActivity, ACTIVITY_GLYPH, type Activity } from "./activity";
import { formatInZone, DEFAULT_TZ } from "./timezone";
import { sendPushToUser } from "./push";
import { log } from "./log";

/** The proactive half of the agent — the thing that makes this AI-native
 *  rather than a chatbot that waits. It READS a host's history (the events
 *  they've actually run) and, when a rhythm emerges — "three Saturday-morning
 *  runs" — reaches out first with a drafted next one. The host just replies.
 *
 *  Delivery reuses the same surfaces as everything else: a message in their
 *  agent thread + a push nudge. Cooldown is enforced against the activity
 *  log (verb "proactive.suggested") so it never nags. */

const WEEKDAYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

const COOLDOWN_MS = 12 * 24 * 3600 * 1000; // ~once every 12 days, per host
const LOOKBACK_MS = 70 * 24 * 3600 * 1000;

interface Suggestion {
  body: string;
  activity: Activity;
  weekday: number;
}

/** Detect a repeating pattern in a host's recent nights and draft the next
 *  one. Returns null when there's no clear rhythm worth acting on. */
export async function draftSuggestionForUser(
  userId: string,
): Promise<Suggestion | null> {
  const since = new Date(Date.now() - LOOKBACK_MS);
  const events = await db.event.findMany({
    where: { hostId: userId, startsAt: { gte: since, lt: new Date() } },
    include: { rsvps: { select: { checkedInAt: true } } },
    orderBy: { startsAt: "desc" },
    take: 8,
  });
  if (events.length < 2) return null; // need a pattern, not a one-off

  // tally the dominant activity and weekday
  const byActivity = new Map<Activity, number>();
  const byWeekday = new Map<number, number>();
  for (const e of events) {
    const tz = e.timezone ?? DEFAULT_TZ;
    const act = eventActivity(e.title, e.vibe);
    const wd = new Date(
      formatInZone(e.startsAt, tz, {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }),
    ).getDay();
    byActivity.set(act, (byActivity.get(act) ?? 0) + 1);
    byWeekday.set(wd, (byWeekday.get(wd) ?? 0) + 1);
  }

  const [topActivity, actCount] = [...byActivity.entries()].sort(
    (a, b) => b[1] - a[1],
  )[0];
  const [topWeekday, wdCount] = [...byWeekday.entries()].sort(
    (a, b) => b[1] - a[1],
  )[0];

  // only surface a genuine cadence: the same thing, ≥2 times
  if (actCount < 2 && wdCount < 2) return null;

  const glyph = ACTIVITY_GLYPH[topActivity] ?? "✶";
  const day = WEEKDAYS[topWeekday];
  const totalThrough = events.reduce(
    (n, e) => n + e.rsvps.filter((r) => r.checkedInAt).length,
    0,
  );

  const body =
    wdCount >= 2
      ? `${glyph} you've hosted ${events.length} lately, most on a ${day}. want me to spin up this ${day}'s? one sentence and the poster's live.`
      : `${glyph} that's ${events.length} ${topActivity} nights you've run — ${totalThrough} through the door total. run the next one? just say when.`;

  return { body, activity: topActivity, weekday: topWeekday };
}

/** Was this host nudged proactively within the cooldown? */
async function recentlyNudged(userId: string): Promise<boolean> {
  const last = await db.activityLog.findFirst({
    where: { actorId: userId, verb: "proactive.suggested" },
    orderBy: { at: "desc" },
  });
  return !!last && Date.now() - +last.at < COOLDOWN_MS;
}

/** Run one proactive pass: for every host with recent activity, draft and
 *  deliver a suggestion (respecting the cooldown). Called from the cron tick.
 *  Returns how many suggestions went out. */
export async function runProactive(): Promise<number> {
  const since = new Date(Date.now() - LOOKBACK_MS);
  const hosts = await db.event.findMany({
    where: { startsAt: { gte: since, lt: new Date() } },
    select: { hostId: true },
    distinct: ["hostId"],
  });

  let sent = 0;
  for (const { hostId } of hosts) {
    try {
      if (await recentlyNudged(hostId)) continue;
      const suggestion = await draftSuggestionForUser(hostId);
      if (!suggestion) continue;

      // land it in the agent thread — replying re-enters the create flow
      await db.agentChat.create({
        data: { userId: hostId, role: "agent", body: suggestion.body },
      });
      await emit({
        actorId: hostId,
        verb: "proactive.suggested",
        objectType: "user",
        objectId: hostId,
        meta: { activity: suggestion.activity },
      });
      await sendPushToUser(hostId, {
        title: "offline",
        body: suggestion.body,
        url: "/",
      });
      sent++;
    } catch (e) {
      log.warn("proactive pass failed for host", { hostId, err: String(e) });
    }
  }
  return sent;
}
