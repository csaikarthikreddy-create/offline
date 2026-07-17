import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { tick } from "@/lib/services";

/** The scheduler tick: day-of reminders + 12h-after reveals.
 *  Point a Vercel cron (or `curl` in dev) at GET /api/cron.
 *  Notifications remain a delivery detail — this only calls services.
 *
 *  Authenticated: this endpoint publishes reveals and fires blasts, so it
 *  must not be world-callable. Set CRON_SECRET and send it as
 *  `Authorization: Bearer <secret>` (Vercel Cron does this automatically).
 *  In production a missing CRON_SECRET fails closed. */

function authorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    // no secret configured → allow only outside production (local dev/demo)
    return process.env.NODE_ENV !== "production";
  }
  const header = req.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  if (header.length !== expected.length) return false;
  try {
    return timingSafeEqual(Buffer.from(header), Buffer.from(expected));
  } catch {
    return false;
  }
}

export async function GET(req: NextRequest) {
  if (!authorized(req)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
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
