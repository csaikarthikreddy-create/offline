import { cookies } from "next/headers";
import { createHmac } from "crypto";
import { db } from "./db";
import { uniqueFromHint, needsRemint, stemFromLegacy } from "./usernames";

/** Phone-first, zero-wall identity: a signed cookie binds the device to a User.
 *  No passwords in v1 — the phone number is the account. */

const COOKIE = "offline_uid";
const secret = () => process.env.SESSION_SECRET ?? "dev-secret-change-me";

const sign = (id: string) =>
  createHmac("sha256", secret()).update(id).digest("hex").slice(0, 24);

export async function setSession(userId: string) {
  const jar = await cookies();
  jar.set(COOKIE, `${userId}.${sign(userId)}`, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
  });
}

export async function clearSession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function getUserId(): Promise<string | null> {
  const jar = await cookies();
  const raw = jar.get(COOKIE)?.value;
  if (!raw) return null;
  const [id, sig] = raw.split(".");
  if (!id || sig !== sign(id)) return null;
  return id;
}

export async function getUser() {
  const id = await getUserId();
  if (!id) return null;
  return db.user.findUnique({ where: { id } });
}

export async function requireUser() {
  const user = await getUser();
  if (!user) throw new Error("not signed in. enter your name + number first");
  return user;
}

const normalizePhone = (p: string) => p.replace(/[^\d+]/g, "");

/** Create-or-find by phone. Typed name → short clean @handle (max 8).
 *  Old long/dotted handles get reminted once. */
export async function join(phone: string, hint?: string) {
  const cleanPhone = normalizePhone(phone);
  if (cleanPhone.length < 7) throw new Error("need a real number");

  const existing = await db.user.findUnique({ where: { phone: cleanPhone } });
  if (existing) {
    if (needsRemint(existing.name)) {
      const name = await uniqueFromHint(
        hint || stemFromLegacy(existing.name),
        existing.id,
      );
      const updated = await db.user.update({
        where: { id: existing.id },
        data: { name },
      });
      await setSession(updated.id);
      return updated;
    }
    await setSession(existing.id);
    return existing;
  }

  const name = await uniqueFromHint(hint);
  const user = await db.user.create({ data: { phone: cleanPhone, name } });
  await setSession(user.id);
  return user;
}

/** Returning user — phone only, restores the session cookie. */
export async function resumeSession(phone: string) {
  const cleanPhone = normalizePhone(phone);
  if (cleanPhone.length < 7) throw new Error("need a real number");

  const existing = await db.user.findUnique({ where: { phone: cleanPhone } });
  if (!existing)
    throw new Error("no account on that number. mint a @ first");

  if (needsRemint(existing.name)) {
    const name = await uniqueFromHint(stemFromLegacy(existing.name), existing.id);
    const updated = await db.user.update({
      where: { id: existing.id },
      data: { name },
    });
    await setSession(updated.id);
    return updated;
  }

  await setSession(existing.id);
  return existing;
}
