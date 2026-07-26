"use server";

import { revalidatePath } from "next/cache";
import { join, resumeSession, requireUser, getUser, clearSession } from "@/lib/session";
import * as svc from "@/lib/services";
import { db } from "@/lib/db";
import { runAgent, type ChatTurn } from "@/lib/agent/run";
import { rateLimit } from "@/lib/ratelimit";
import { otpEnforced, requestOtp, verifyOtp } from "@/lib/otp";

/** Server actions — thin wrappers: session + service call + revalidate.
 *  Every mutation here has a sibling in the agent tool registry calling
 *  the identical service function. */

type Result<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string };

const attempt = async <T>(fn: () => Promise<T>): Promise<Result<T>> => {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
};

/** Ask for a verification code. Returns devCode only when no sender exists. */
export async function requestOtpAction(phone: string) {
  return attempt(() => requestOtp(phone));
}

export async function joinAction(phone: string, hint?: string, otp?: string) {
  return attempt(async () => {
    rateLimit(`join:${phone.replace(/\D/g, "")}`, 5, 60 * 60 * 1000, "joining");
    if (otpEnforced()) {
      if (!otp) return { otpRequired: true as const, name: null };
      await verifyOtp(phone, otp);
    }
    const u = await join(phone, hint);
    revalidatePath("/");
    revalidatePath("/me");
    revalidatePath("/join");
    return { name: u.name };
  });
}

export async function signInAction(phone: string, otp?: string) {
  return attempt(async () => {
    rateLimit(`join:${phone.replace(/\D/g, "")}`, 5, 60 * 60 * 1000, "signing in");
    if (otpEnforced()) {
      if (!otp) return { otpRequired: true as const, name: null };
      await verifyOtp(phone, otp);
    }
    const u = await resumeSession(phone);
    revalidatePath("/");
    revalidatePath("/me");
    revalidatePath("/join");
    return { name: u.name };
  });
}

export async function signOutAction() {
  await clearSession();
  revalidatePath("/");
  revalidatePath("/me");
  revalidatePath("/join");
}

export async function updateSettingsAction(patch: {
  showPhone?: boolean;
  networkOpen?: boolean;
  crushOpen?: boolean;
  linkedin?: string | null;
}) {
  return attempt(async () => {
    const user = await requireUser();
    await svc.updateUserSettings(user.id, patch);
    revalidatePath("/me");
  });
}

export async function setAvatarAction(rsvpId: string | null) {
  return attempt(async () => {
    const user = await requireUser();
    await svc.setAvatar(user.id, rsvpId);
    revalidatePath("/me");
  });
}

export async function whoAmI() {
  const u = await getUser();
  return u ? { id: u.id, name: u.name } : null;
}

export async function rsvpAction(
  slug: string,
  status: svc.RsvpStatus,
  inviteKey?: string | null,
) {
  return attempt(async () => {
    const user = await requireUser();
    rateLimit(`rsvp:${user.id}`, 30, 60 * 1000, "rsvp flip-flopping");
    const r = await svc.rsvp(slug, user.id, status, inviteKey);
    revalidatePath(`/e/${slug}`);
    return { guestNumber: r.guestNumber, status: r.status };
  });
}

export async function chatSendAction(
  slug: string,
  body: string,
  inviteKey?: string | null,
) {
  return attempt(async () => {
    const user = await requireUser();
    rateLimit(`chat:${user.id}`, 20, 60 * 1000, "chatting");
    await svc.sendMessage(slug, user.id, body, "chat", inviteKey);
  });
}

/** tap-react on a chat message ✶ the room's low-effort color */
export async function reactAction(slug: string, messageId: string, emoji: string) {
  return attempt(async () => {
    const user = await requireUser();
    rateLimit(`react:${user.id}`, 60, 60 * 1000, "reacting");
    return svc.toggleChatReaction(slug, user.id, messageId, emoji);
  });
}

/** the "still in? tap yes" one-tap reply */
export async function stillInAction(slug: string) {
  return attempt(async () => {
    const user = await requireUser();
    await svc.rsvp(slug, user.id, "in");
    await svc.sendMessage(slug, user.id, "yes ✓", "chat");
  });
}

export async function checkinAction(
  slug: string,
  proof: { token?: string; code?: string },
) {
  return attempt(async () => {
    const user = await requireUser();
    // the tight one: door codes are guessable words — 10 tries a minute
    // keeps a stranger from brute-forcing their way past the door
    rateLimit(`checkin:${user.id}`, 10, 60 * 1000, "door knocking");
    const r = await svc.checkInAtDoor(slug, user.id, proof);
    revalidatePath(`/e/${slug}`);
    return { checkedIn: !!r.checkedInAt };
  });
}

/** @deprecated use checkinAction */
export async function knockAction(
  slug: string,
  proof: { token?: string; code?: string },
) {
  return checkinAction(slug, proof);
}

/** sign your one shot ✶ one line, revealed with the album */
export async function shotNoteAction(slug: string, note: string) {
  return attempt(async () => {
    const user = await requireUser();
    await svc.addShotNote(slug, user.id, note);
  });
}

/** host-only: the one broadcast ♥ in the album footer */
export async function hostToastAction(slug: string, body: string) {
  return attempt(async () => {
    const user = await requireUser();
    await svc.hostToast(user.id, slug, body);
    revalidatePath(`/e/${slug}/reveal`);
  });
}

export async function tapAction(slug: string, toUserId: string, kind: svc.TapKind) {
  return attempt(async () => {
    const user = await requireUser();
    rateLimit(`tap:${user.id}`, 60, 60 * 60 * 1000, "tapping");
    const result = await svc.tap(slug, user.id, toUserId, kind);
    revalidatePath(`/e/${slug}/reveal`);
    return result;
  });
}

/** title a finished roll of film — a chapter name for 12 hangs */
export async function renameRollAction(index: number, name: string) {
  return attempt(async () => {
    const user = await requireUser();
    const clean = name.trim().toLowerCase().slice(0, 40);
    const { db } = await import("@/lib/db");
    await db.roll.upsert({
      where: { userId_index: { userId: user.id, index } },
      update: { name: clean || null },
      create: { userId: user.id, index, name: clean || null },
    });
    revalidatePath("/me");
  });
}

/** the undo window ✶ take a tap back while it's still one-sided */
export async function untapAction(slug: string, toUserId: string, kind: svc.TapKind) {
  return attempt(async () => {
    const user = await requireUser();
    await svc.untap(slug, user.id, toUserId, kind);
    revalidatePath(`/e/${slug}/reveal`);
  });
}

export async function consentAction(connectionId: string, yes: boolean) {
  return attempt(async () => {
    const user = await requireUser();
    return svc.answerConsent(connectionId, user.id, yes);
  });
}

/** host-only: print the address on the public flyer, or keep it ticket-only */
export async function posterAddressAction(slug: string, show: boolean) {
  return attempt(async () => {
    const user = await requireUser();
    await svc.setPosterAddress(user.id, slug, show);
    revalidatePath(`/e/${slug}`);
  });
}

/** host-only: switch the invite to one of the 10 palette variants */
export async function setPaletteAction(slug: string, paletteId: string) {
  return attempt(async () => {
    const user = await requireUser();
    await svc.setEventPalette(user.id, slug, paletteId);
    revalidatePath(`/e/${slug}`);
  });
}

/** host-only: restyle any poster knob — palette, paper, type, effect, flair */
export async function restyleAction(slug: string, patch: svc.RestylePatch) {
  return attempt(async () => {
    const user = await requireUser();
    await svc.restyleEvent(user.id, slug, patch);
    revalidatePath(`/e/${slug}`);
  });
}

/** host-only: fix the details — title, when, where, capacity */
export async function updateEventAction(
  slug: string,
  patch: {
    title?: string;
    address?: string;
    capacity?: number;
    startsAt?: string; // ISO
    vibe?: string;
    finePrint?: string;
    about?: string | null;
    visibility?: svc.Visibility;
  },
) {
  return attempt(async () => {
    const user = await requireUser();
    await svc.updateEvent(user.id, slug, {
      ...patch,
      startsAt: patch.startsAt ? new Date(patch.startsAt) : undefined,
    });
    revalidatePath(`/e/${slug}`);
  });
}

/** host-only: mint a named personal invite for a private event */
export async function createInviteAction(
  slug: string,
  label: string,
  maxUses?: number,
) {
  return attempt(async () => {
    const user = await requireUser();
    rateLimit(`invite:${user.id}`, 20, 60 * 1000, "inviting");
    const invite = await svc.createInvite(user.id, slug, label, maxUses);
    revalidatePath(`/e/${slug}`);
    return { token: invite.token };
  });
}

/** host-only: kill one invite without touching the others */
export async function revokeInviteAction(slug: string, inviteId: string) {
  return attempt(async () => {
    const user = await requireUser();
    await svc.revokeInvite(user.id, slug, inviteId);
    revalidatePath(`/e/${slug}`);
  });
}

/** host-only: call it off. everyone going hears at once. */
export async function cancelEventAction(slug: string, reason?: string) {
  return attempt(async () => {
    const user = await requireUser();
    await svc.cancelEvent(user.id, slug, reason);
    revalidatePath(`/e/${slug}`);
  });
}

/** host-only: apply a vibe from the library — the whole look in one tap */
export async function applyVibeAction(slug: string, vibeId: string) {
  return attempt(async () => {
    const user = await requireUser();
    rateLimit(`vibe:${user.id}`, 10, 60 * 1000, "vibing");
    await svc.applyVibe(user.id, slug, vibeId);
    revalidatePath(`/e/${slug}`);
  });
}

/** host-only: re-roll the whole look in one tap */
export async function shuffleLookAction(slug: string) {
  return attempt(async () => {
    const user = await requireUser();
    await svc.shuffleEventLook(user.id, slug);
    revalidatePath(`/e/${slug}`);
  });
}

/** host-only: develop the album now instead of waiting 12 hours */
export async function revealNowAction(slug: string) {
  return attempt(async () => {
    const user = await requireUser();
    const e = await svc.getEventBySlug(slug);
    if (!e || e.hostId !== user.id) throw new Error("host only");
    await svc.publishReveal(slug, true);
    revalidatePath(`/e/${slug}`);
  });
}

export async function agentSendAction(message: string, timezone?: string) {
  return attempt(async () => {
    const user = await requireUser();
    rateLimit(`agent:${user.id}`, 10, 60 * 1000, "agent chatting"); // burst
    await svc.chargeAgentCall(user.id); // durable daily spend cap
    const clean = message.trim().slice(0, 600);
    if (!clean) throw new Error("say something");

    await db.agentChat.create({
      data: { userId: user.id, role: "user", body: clean },
    });
    // latest 30 turns, oldest→newest — desc+reverse so new messages are never cut off
    const rows = await db.agentChat.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    rows.reverse();
    const history: ChatTurn[] = rows.map((r) => ({
      role: r.role as "user" | "agent",
      body: r.body,
    }));
    const reply = await runAgent(user, history, timezone);
    await db.agentChat.create({
      data: { userId: user.id, role: "agent", body: reply },
    });
    return { reply };
  });
}

export async function agentHistory() {
  const user = await getUser();
  if (!user) return [];
  // the surface stays fresh — yesterday's planning is done, the event page
  // holds the record. (the agent itself still remembers on send.)
  const rows = await db.agentChat.findMany({
    where: {
      userId: user.id,
      createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    },
    orderBy: { createdAt: "asc" },
    take: 50,
  });
  return rows.map((r) => ({ role: r.role, body: r.body, id: r.id }));
}

// ---------- account data rights ----------

/** Download everything we hold on you — the export right the policy promises. */
export async function exportMyDataAction() {
  return attempt(async () => {
    const user = await requireUser();
    return svc.exportUserData(user.id);
  });
}

/** Permanently delete the account and all attributable data, then sign out. */
export async function deleteAccountAction() {
  return attempt(async () => {
    const user = await requireUser();
    await svc.deleteAccount(user.id);
    await clearSession();
    revalidatePath("/");
    revalidatePath("/me");
  });
}

// ---------- web push ----------

export async function savePushSubscriptionAction(sub: {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}) {
  return attempt(async () => {
    const user = await requireUser();
    await svc.savePushSubscription(user.id, sub);
  });
}

export async function dropPushSubscriptionAction(endpoint: string) {
  return attempt(() => svc.dropPushSubscription(endpoint));
}
