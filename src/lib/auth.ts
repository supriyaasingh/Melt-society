import "server-only";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { prisma } from "./db";
import { keyedHash, randomToken } from "./crypto";
import { HttpError } from "./request";
import { can, type Permission, type Role } from "./permissions";

const BCRYPT_COST = 12;
export const SESSION_COOKIE = process.env.NODE_ENV === "production" ? "__Host-ms_admin" : "ms_admin";
const ABSOLUTE_TTL_MS = 12 * 60 * 60 * 1000; // 12h
const IDLE_TTL_MS = 2 * 60 * 60 * 1000; // 2h
export const MAX_FAILED_LOGINS = 5;
export const LOCKOUT_MS = 15 * 60 * 1000;

// Compared against when an email doesn't exist, so response timing doesn't reveal valid accounts.
let dummyHash: Promise<string> | null = null;
const getDummyHash = () => (dummyHash ??= bcrypt.hash(randomToken(16), BCRYPT_COST));

export const hashPassword = (pw: string) => bcrypt.hash(pw, BCRYPT_COST);
export const verifyPassword = async (pw: string, hash: string | null | undefined) =>
  bcrypt.compare(pw, hash || (await getDummyHash()));

export type AdminContext = {
  id: number;
  email: string;
  name: string;
  role: Role;
  sessionId: number;
};

export async function createSession(adminUserId: number, userAgent: string | null, ipHash: string) {
  const token = randomToken(32);
  const now = Date.now();
  await prisma.adminSession.create({
    data: {
      tokenHash: keyedHash(`session:${token}`),
      adminUserId,
      userAgent: userAgent?.slice(0, 255) ?? null,
      ipHash,
      expiresAt: new Date(now + ABSOLUTE_TTL_MS),
    },
  });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: ABSOLUTE_TTL_MS / 1000,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.adminSession.deleteMany({ where: { tokenHash: keyedHash(`session:${token}`) } });
  }
  jar.delete(SESSION_COOKIE);
}

/** Resolve the logged-in admin from the session cookie (memoised per request). */
export const getAdmin = cache(async (): Promise<AdminContext | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const session = await prisma.adminSession.findUnique({
    where: { tokenHash: keyedHash(`session:${token}`) },
    include: { adminUser: { select: { id: true, email: true, name: true, role: true, isActive: true, passwordChangedAt: true } } },
  });
  const now = Date.now();
  if (
    !session ||
    session.expiresAt.getTime() < now ||
    session.lastSeenAt.getTime() < now - IDLE_TTL_MS ||
    !session.adminUser.isActive ||
    session.adminUser.passwordChangedAt.getTime() > session.createdAt.getTime() + 1000
  ) {
    if (session) await prisma.adminSession.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }
  if (session.lastSeenAt.getTime() < now - 5 * 60 * 1000) {
    await prisma.adminSession.update({ where: { id: session.id }, data: { lastSeenAt: new Date() } }).catch(() => {});
  }
  const u = session.adminUser;
  return { id: u.id, email: u.email, name: u.name, role: u.role as Role, sessionId: session.id };
});

/** For admin pages (server components). Redirects to login / dashboard. */
export async function requireAdminPage(permission: Permission = "viewDashboard"): Promise<AdminContext> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  if (!can(admin.role, permission)) redirect("/admin?denied=1");
  return admin;
}

/** For admin API routes. Throws 401/403 HttpErrors. */
export async function requireAdminApi(permission: Permission): Promise<AdminContext> {
  const admin = await getAdmin();
  if (!admin) throw new HttpError(401, "Not signed in");
  if (!can(admin.role, permission)) throw new HttpError(403, "You don't have permission to do that");
  return admin;
}
