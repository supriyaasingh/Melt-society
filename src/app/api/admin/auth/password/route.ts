import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createSession, hashPassword, requireAdminApi, verifyPassword } from "@/lib/auth";
import { assertSameOrigin, enforceRateLimit, HttpError, ipHash, readJson, route } from "@/lib/request";
import { changePasswordSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";

export const POST = route(async (req) => {
  assertSameOrigin(req);
  const admin = await requireAdminApi("viewDashboard");
  await enforceRateLimit(req, "pw-change", 5, 900);
  const { currentPassword, newPassword } = await readJson(req, changePasswordSchema, 1000);
  const user = await prisma.adminUser.findUniqueOrThrow({ where: { id: admin.id } });
  if (!(await verifyPassword(currentPassword, user.passwordHash))) throw new HttpError(400, "Current password is incorrect", { fields: { currentPassword: "Incorrect password" } });
  await prisma.adminUser.update({ where: { id: admin.id }, data: { passwordHash: await hashPassword(newPassword), passwordChangedAt: new Date() } });
  await prisma.adminSession.deleteMany({ where: { adminUserId: admin.id } }); // sign out everywhere
  await createSession(admin.id, req.headers.get("user-agent"), ipHash(req));
  await audit(admin.id, "password.changed", "admin_user", admin.id, undefined, ipHash(req));
  return NextResponse.json({ ok: true });
});
