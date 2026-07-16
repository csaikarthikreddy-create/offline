import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hasEventAccess } from "@/lib/services";
import { getUserId } from "@/lib/session";

/** Polling endpoint for the live bits of the event page:
 *  spot counter, lineup, group chat, viewer status.
 *  The host never counts as a guest; the door code ships only to the host. */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const viewerId = await getUserId();

  const event = await db.event.findUnique({
    where: { slug },
    include: {
      rsvps: { include: { user: true }, orderBy: { guestNumber: "asc" } },
      messages: {
        orderBy: { createdAt: "asc" },
        take: 100,
        include: { user: true, reactions: true },
      },
    },
  });
  if (!event) return NextResponse.json({ error: "not found" }, { status: 404 });

  // private nights answer like they don't exist without the invite key
  const key = new URL(req.url).searchParams.get("k");
  if (!(await hasEventAccess(event, viewerId, key)))
    return NextResponse.json({ error: "not found" }, { status: 404 });

  const isHost = viewerId === event.hostId;
  const guests = event.rsvps.filter((r) => r.userId !== event.hostId);
  const inCount = guests.filter((r) => r.status === "in").length;
  const checkedInCount = guests.filter((r) => r.checkedInAt).length;
  // the album shows every shot incl. the host's — the counter must agree
  const shotCount = event.rsvps.filter((r) => r.shotData).length;
  const mine =
    viewerId && !isHost ? guests.find((r) => r.userId === viewerId) : null;
  // the guest list is for guests: sign in (or host it) to see who's coming
  const canSeeLineup = isHost || !!viewerId;
  // the chat is for the LIST — reading matches the speaking gate: host or
  // anyone with a live rsvp. passersby see the room, not the conversation,
  // and a "no" closes the door behind you (a fresh rsvp reopens it).
  const onList =
    isHost ||
    (!!viewerId &&
      event.rsvps.some(
        (r) => r.userId === viewerId && r.status !== "not_perceived",
      ));

  return NextResponse.json({
    title: event.title,
    startsAt: event.startsAt,
    timezone: event.timezone,
    capacity: event.capacity,
    stylePack: event.stylePack,
    vibe: event.vibe,
    finePrint: event.finePrint,
    byob: event.byob,
    spotsTaken: inCount,
    checkedInCount,
    shotCount,
    revealed: !!event.revealedAt,
    canceled: !!event.canceledAt,
    isHost,
    // the host is in the room too — their one shot rides their own rsvp row
    hostTookShot: isHost
      ? !!event.rsvps.find((r) => r.userId === viewerId)?.shotData
      : false,
    doorCode: isHost ? event.secretCode : null,
    // the address prints on the ticket once you're a yes (host always sees it)
    address: isHost || mine?.status === "in" ? event.address : null,
    me: mine
      ? {
          status: mine.status,
          guestNumber: mine.guestNumber,
          checkedIn: !!mine.checkedInAt,
          tookShot: !!mine.shotData,
        }
      : null,
    lineupHidden: !canSeeLineup,
    // your own face never sits in the crowd — the lineup is who ELSE is coming
    lineup: canSeeLineup
      ? guests
          .filter((r) => r.status !== "not_perceived" && r.userId !== viewerId)
          .map((r) => ({
            name: r.user.name,
            userId: r.userId,
            hasAvatar:
              !!r.user.avatarRsvpId || (!!event.revealedAt && !!r.shotData),
            // busts the browser cache the moment someone recasts their face
            avatarV: r.user.avatarRsvpId ?? "",
            guestNumber: r.guestNumber,
            status: r.status,
            // who's PHYSICALLY here right now is for the list, not for
            // anyone signed-in and curious — the lineup shows who's coming,
            // live arrival stays inside the room
            checkedIn: onList ? !!r.checkedInAt : false,
          }))
      : [],
    chatHidden: !onList,
    messages: onList
      ? event.messages.map((m) => {
          // fold reactions into { emoji: count } + which ones I've tapped
          const counts: Record<string, number> = {};
          const mine: string[] = [];
          for (const r of m.reactions) {
            counts[r.emoji] = (counts[r.emoji] ?? 0) + 1;
            if (r.userId === viewerId) mine.push(r.emoji);
          }
          return {
            id: m.id,
            from: m.user?.name ?? "offline (agent)",
            isAgent: !m.userId,
            kind: m.kind,
            body: m.body,
            at: m.createdAt,
            reactions: counts,
            myReactions: mine,
          };
        })
      : [],
  });
}
