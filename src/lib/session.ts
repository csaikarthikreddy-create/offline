import { cookies } from "next/headers";
import { createHmac } from "crypto";
import { db } from "./db";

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
  if (!user) throw new Error("not signed in — enter your name + number first");
  return user;
}

const normalizePhone = (p: string) => p.replace(/[^\d+]/g, "");

/** Create-or-find by phone; sets the session cookie. */
export async function join(name: string, phone: string) {
  const cleanPhone = normalizePhone(phone);
  const cleanName = name.trim().toLowerCase();
  if (!cleanName || cleanPhone.length < 7)
    throw new Error("need a name and a real number");
  const user = await db.user.upsert({
    where: { phone: cleanPhone },
    update: { name: cleanName },
    create: { phone: cleanPhone, name: cleanName },
  });
  await setSession(user.id);
  return user;
}
