import { cookies } from "next/headers";
import { db } from "./db";
import { sign, verify } from "./secrets";
import { uniqueFromHint, needsRemint, stemFromLegacy } from "./usernames";

/** Phone-first, zero-wall identity: a signed cookie binds the device to a User.
 *  No passwords in v1 — the phone number is the account. The cookie carries an
 *  expiry inside the signature, so a leaked cookie dies (90 days) instead of
 *  being valid forever, and the signing key is namespaced (see secrets.ts). */

const COOKIE = "offline_uid";
const MAX_AGE_S = 60 * 60 * 24 * 90; // 90 days

export async function setSession(userId: string) {
  const jar = await cookies();
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE_S;
  const payload = `${userId}.${exp}`;
  jar.set(COOKIE, `${payload}.${sign("session", payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: MAX_AGE_S,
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
  const [id, exp, sig] = raw.split(".");
  // require the new signed-with-expiry format; legacy 2-part cookies are
  // rejected (re-sign in on next visit) rather than trusted forever
  if (!id || !exp || !sig) return null;
  if (!verify("session", `${id}.${exp}`, sig)) return null;
  if (Number(exp) * 1000 < Date.now()) return null;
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

/** Digits only; bare 10-digit US numbers get country code 1 so
 *  555-010-1234, +1 555 010 1234, and +15550101234 all resolve the same. */
export function canonicalPhone(p: string): string {
  const digits = p.replace(/\D/g, "");
  if (digits.length < 7) throw new Error("need a real number");
  if (digits.length === 10) return `1${digits}`;
  return digits;
}

async function findUserByPhone(raw: string) {
  const target = canonicalPhone(raw);
  const users = await db.user.findMany();
  return users.find((u) => canonicalPhone(u.phone) === target) ?? null;
}

/** Create-or-find by phone. Typed name → short clean @handle (max 8).
 *  Old long/dotted handles get reminted once. */
export async function join(phone: string, hint?: string) {
  const canon = canonicalPhone(phone);
  const existing = await findUserByPhone(phone);
  if (existing) {
    if (needsRemint(existing.name)) {
      const name = await uniqueFromHint(
        hint || stemFromLegacy(existing.name),
        existing.id,
      );
      const updated = await db.user.update({
        where: { id: existing.id },
        data: { name, phone: canon },
      });
      await setSession(updated.id);
      return updated;
    }
    if (existing.phone !== canon) {
      const updated = await db.user.update({
        where: { id: existing.id },
        data: { phone: canon },
      });
      await setSession(updated.id);
      return updated;
    }
    await setSession(existing.id);
    return existing;
  }

  const name = await uniqueFromHint(hint);
  const user = await db.user.create({ data: { phone: canon, name } });
  await setSession(user.id);
  return user;
}

/** Returning user — phone only, restores the session cookie. */
export async function resumeSession(phone: string) {
  const existing = await findUserByPhone(phone);
  if (!existing)
    throw new Error(
      "no account on that number ✶ tap new here and mint your @",
    );

  const canon = canonicalPhone(phone);
  if (needsRemint(existing.name)) {
    const name = await uniqueFromHint(stemFromLegacy(existing.name), existing.id);
    const updated = await db.user.update({
      where: { id: existing.id },
      data: { name, phone: canon },
    });
    await setSession(updated.id);
    return updated;
  }

  if (existing.phone !== canon) {
    const updated = await db.user.update({
      where: { id: existing.id },
      data: { phone: canon },
    });
    await setSession(updated.id);
    return updated;
  }

  await setSession(existing.id);
  return existing;
}
