import { NextResponse } from "next/server";
import { tick } from "@/lib/services";

/** The scheduler tick: day-of reminders + 12h-after reveals.
 *  Point a Vercel cron (or `curl` in dev) at GET /api/cron.
 *  Notifications remain a delivery detail — this only calls services. */
export async function GET() {
  try {
    const result = await tick();
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    console.error("[cron]", e);
    return NextResponse.json(
      { ok: false, error: (e as Error).message },
      { status: 500 },
    );
  }
}
