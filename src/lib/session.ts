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
