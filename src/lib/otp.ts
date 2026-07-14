import { createHash, randomInt } from "crypto";
import { db } from "./db";
import { canonicalPhone } from "./session";
import { sendWhatsApp } from "./whatsapp";
import { rateLimit } from "./ratelimit";

/** Phone verification. The number IS the identity, so claiming one has to
 *  cost proof. Enforcement is env-gated: set OTP_ENFORCE=1 once a real
 *  sender exists (whatsapp business creds double as the sms channel).
 *  Without a sender, dev mode returns the code so the flow stays testable. */

const TTL_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export const otpEnforced = () => process.env.OTP_ENFORCE === "1";

const hash = (code: string) => createHash("sha256").update(code).digest("hex");

/** Mint + deliver a code. Returns the code only in dev (no sender). */
export async function requestOtp(rawPhone: string) {
  const phone = canonicalPhone(rawPhone);
  if (!phone || phone.length < 7) throw new Error("that's not a phone number");
  rateLimit(`otp:${phone}`, 3, 10 * 60 * 1000, "code requesting");

  const code = String(randomInt(100000, 999999));
  await db.otpCode.upsert({
    where: { phone },
    update: { codeHash: hash(code), expiresAt: new Date(Date.now() + TTL_MS), attempts: 0 },
    create: { phone, codeHash: hash(code), expiresAt: new Date(Date.now() + TTL_MS) },
  });

  const sent = await sendWhatsApp(phone, `your offline code: ${code}. five minutes, one use.`).catch(
    () => false,
  );
  if (sent) return { sent: true as const };
  // no sender configured — dev mode surfaces the code so the flow works
  console.log(`[otp] dev code for ${phone}: ${code}`);
  return { sent: false as const, devCode: code };
}

/** Check a code. Consumes it on success; counts attempts on failure. */
export async function verifyOtp(rawPhone: string, code: string) {
  const phone = canonicalPhone(rawPhone);
  const row = await db.otpCode.findUnique({ where: { phone } });
  if (!row || row.expiresAt < new Date()) throw new Error("code expired ✶ request a fresh one");
  if (row.attempts >= MAX_ATTEMPTS) throw new Error("too many tries ✶ request a fresh code");
  if (row.codeHash !== hash(code.trim())) {
    await db.otpCode.update({ where: { phone }, data: { attempts: { increment: 1 } } });
    throw new Error("wrong code");
  }
  await db.otpCode.delete({ where: { phone } });
  return true;
}
