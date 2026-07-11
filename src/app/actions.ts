"use server";

import { revalidatePath } from "next/cache";
import { join, requireUser, getUser } from "@/lib/session";
import * as svc from "@/lib/services";
import { db } from "@/lib/db";
import { runAgent, type ChatTurn } from "@/lib/agent/run";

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

export async function joinAction(name: string, phone: string) {
  return attempt(async () => {
    const u = await join(name, phone);
    return { name: u.name };
  });
}

export async function whoAmI() {
  const u = await getUser();
  return u ? { id: u.id, name: u.name } : null;
}

export async function rsvpAction(slug: string, status: svc.RsvpStatus) {
  return attempt(async () => {
    const user = await requireUser();
    const r = await svc.rsvp(slug, user.id, status);
    revalidatePath(`/e/${slug}`);
    return { guestNumber: r.guestNumber, status: r.status };
  });
}

export async function scratchAction(slug: string) {
  return attempt(async () => {
    const user = await requireUser();
    return { address: await svc.scratch(slug, user.id) };
  });
}

export async function chatSendAction(slug: string, body: string) {
  return attempt(async () => {
    const user = await requireUser();
    await svc.sendMessage(slug, user.id, body);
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
    await svc.checkIn(slug, user.id, proof);
    revalidatePath(`/e/${slug}`);
  });
}

export async function shotAction(slug: string, dataUrl: string) {
  return attempt(async () => {
    const user = await requireUser();
    await svc.saveShot(slug, user.id, dataUrl);
  });
}

export async function tapAction(slug: string, toUserId: string, kind: svc.TapKind) {
  return attempt(async () => {
    const user = await requireUser();
    await svc.tap(slug, user.id, toUserId, kind);
    revalidatePath(`/e/${slug}/reveal`);
  });
}

export async function consentAction(connectionId: string, yes: boolean) {
  return attempt(async () => {
    const user = await requireUser();
    await svc.answerConsent(connectionId, user.id, yes);
  });
}

/** host-only: develop the album now instead of waiting for morning */
export async function revealNowAction(slug: string) {
  return attempt(async () => {
    const user = await requireUser();
    const e = await svc.getEventBySlug(slug);
    if (!e || e.hostId !== user.id) throw new Error("host only");
    await svc.publishReveal(slug, true);
    revalidatePath(`/e/${slug}`);
  });
}

export async function agentSendAction(message: string) {
  return attempt(async () => {
    const user = await requireUser();
    const clean = message.trim().slice(0, 600);
    if (!clean) throw new Error("say something");

    await db.agentChat.create({
      data: { userId: user.id, role: "user", body: clean },
    });
    const rows = await db.agentChat.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
      take: 30,
    });
    const history: ChatTurn[] = rows.map((r) => ({
      role: r.role as "user" | "agent",
      body: r.body,
    }));
    const reply = await runAgent(user, history);
    await db.agentChat.create({
      data: { userId: user.id, role: "agent", body: reply },
    });
    return { reply };
  });
}

export async function agentHistory() {
  const user = await getUser();
  if (!user) return [];
  const rows = await db.agentChat.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
    take: 50,
  });
  return rows.map((r) => ({ role: r.role, body: r.body, id: r.id }));
}
