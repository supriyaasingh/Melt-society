import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createSession, LOCKOUT_MS, MAX_FAILED_LOGINS, verifyPassword } from "@/lib/auth";
import { assertSameOrigin, HttpError, ipHash, readJson, route } from "@/lib/request";
import { rateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";

const GENERIC = "Incorrect email or password";

export const POST = route(async (req) => {
  assertSameOrigin(req);
  const ip = ipHash(req);
  const ipLimit = await rateLimit(`login-ip:${ip}`, 10, 15 * 60);
  if (!ipLimit.ok) throw new HttpError(429, "Too many sign-in attempts. Please wait and try again.", { retryAfter: ipLimit.retryAfterSec });
  const { email, password } = await readJson(req, loginSchema, 1000);
  const emailLimit = await rateLimit(`login-email:${email}`, 10, 15 * 60);
  if (!emailLimit.ok) throw new HttpError(429, "Too many sign-in attempts. Please wait and try again.", { retryAfter: emailLimit.retryAfterSec });

  const user = await prisma.adminUser.findUnique({ where: { email } });
  const valid = await verifyPassword(password, user?.passwordHash); // always runs bcrypt (timing-safe for unknown emails)

  if (!user || !user.isActive) {
    await audit(null, "login.failed", "admin_user", null, { reason: "unknown_or_inactive" }, ip);
    throw new HttpError(401, GENERIC);
  }
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    await audit(user.id, "login.locked", "admin_user", user.id, undefined, ip);
    throw new HttpError(423, "This account is temporarily locked after several failed attempts. Try again later.");
  }
  if (!valid) {
    const attempts = user.failedLoginAttempts + 1;
    await prisma.adminUser.update({
      where: { id: user.id },
      data: { failedLoginAttempts: attempts, lockedUntil: attempts >= MAX_FAILED_LOGINS ? new Date(Date.now() + LOCKOUT_MS) : null },
    });
    await audit(user.id, "login.failed", "admin_user", user.id, { attempts }, ip);
    throw new HttpError(401, GENERIC);
  }
  await prisma.adminUser.update({ where: { id: user.id }, data: { failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: new Date() } });
  await createSession(user.id, req.headers.get("user-agent"), ip);
  await audit(user.id, "login.success", "admin_user", user.id, undefined, ip);
  return NextResponse.json({ ok: true });
});
