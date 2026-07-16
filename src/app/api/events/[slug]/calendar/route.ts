import { db } from "@/lib/db";
import { hasEventAccess } from "@/lib/services";
import { getUserId } from "@/lib/session";
import { appOrigin } from "@/lib/whatsapp";

/** Add-to-calendar — a standards .ics for the event. DTSTART is emitted in
 *  UTC (…Z) from the true instant, so it lands at the right local time in
 *  every guest's calendar regardless of their zone. Default 3h duration. */

const DUR_MS = 3 * 60 * 60 * 1000;

const icsDate = (d: Date) =>
  d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

// escape per RFC 5545 (commas, semicolons, newlines)
const esc = (s: string) =>
  s.replace(/\\/g, "\\\\").replace(/[,;]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const viewerId = await getUserId();
  const event = await db.event.findUnique({ where: { slug } });
  if (!event) return new Response("not found", { status: 404 });

  const key = new URL(req.url).searchParams.get("k");
  if (!(await hasEventAccess(event, viewerId, key)))
    return new Response("not found", { status: 404 });

  const origin = appOrigin() || new URL(req.url).origin;
  const url = `${origin}/e/${event.slug}`;
  const start = event.startsAt;
  const end = new Date(+start + DUR_MS);
  // guests see the address only once they're in; the invite still lands
  const showAddr =
    viewerId === event.hostId ||
    event.addressOnPoster ||
    event.visibility === "open";

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//offline//events//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${event.id}@offline`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${esc(event.title)}`,
    `DESCRIPTION:${esc(`${event.finePrint}\n${url}`)}`,
    ...(showAddr ? [`LOCATION:${esc(event.address)}`] : []),
    `URL:${url}`,
    event.canceledAt ? "STATUS:CANCELLED" : "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return new Response(lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${event.slug}.ics"`,
      "Cache-Control": "no-store",
    },
  });
}
