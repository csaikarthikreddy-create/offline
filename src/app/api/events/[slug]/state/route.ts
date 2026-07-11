import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getUserId } from "@/lib/session";

/** Polling endpoint for the live bits of the event page:
 *  spot counter, lineup, group chat, viewer status. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const viewerId = await getUserId();

  const event = await db.event.findUnique({
    where: { slug },
    include: {
      rsvps: { include: { user: true }, orderBy: { guestNumber: "asc" } },
      messages: { orderBy: { createdAt: "asc" }, take: 100, include: { user: true } },
    },
  });
  if (!event) return NextResponse.json({ error: "not found" }, { status: 404 });

  const inCount = event.rsvps.filter((r) => r.status === "in").length;
  const mine = viewerId ? event.rsvps.find((r) => r.userId === viewerId) : null;

  return NextResponse.json({
    title: event.title,
    startsAt: event.startsAt,
    capacity: event.capacity,
    spotsTaken: inCount,
    revealed: !!event.revealedAt,
    isHost: viewerId === event.hostId,
    me: mine
      ? {
          status: mine.status,
          guestNumber: mine.guestNumber,
          scratched: !!mine.scratchedAt,
          checkedIn: !!mine.checkedInAt,
          tookShot: !!mine.shotData,
        }
      : null,
    lineup: event.rsvps
      .filter((r) => r.status !== "not_perceived")
      .map((r) => ({
        name: r.user.name,
        guestNumber: r.guestNumber,
        status: r.status,
      })),
    messages: event.messages.map((m) => ({
      id: m.id,
      from: m.user?.name ?? "offline (agent)",
      isAgent: !m.userId,
      kind: m.kind,
      body: m.body,
      at: m.createdAt,
    })),
  });
}
