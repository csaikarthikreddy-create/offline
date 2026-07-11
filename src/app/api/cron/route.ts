import { NextResponse } from "next/server";
import { tick } from "@/lib/services";

/** The scheduler tick: day-of reminders + morning-after reveals.
 *  Point a Vercel cron (or `curl` in dev) at GET /api/cron.
 *  Notifications remain a delivery detail — this only calls services. */
export async function GET() {
  const result = await tick();
  return NextResponse.json({ ok: true, ...result });
}
