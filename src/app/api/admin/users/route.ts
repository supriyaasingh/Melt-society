import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword, requireAdminApi } from "@/lib/auth";
import { assertSameOrigin, HttpError, ipHash, readJson, route } from "@/lib/request";
import { adminCreateSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";

export const POST = route(async (req) => {
  assertSameOrigin(req);
  const admin = await requireAdminApi("manageAdmins");
  const input = await readJson(req, adminCreateSchema, 2000);
  if (await prisma.adminUser.findUnique({ where: { email: input.email } })) throw new HttpError(409, "An admin with that email already exists");
  const u = await prisma.adminUser.create({ data: { name: input.name, email: input.email, role: input.role, passwordHash: await hashPassword(input.password) } });
  await audit(admin.id, "admin.create", "admin_user", u.id, { role: u.role }, ipHash(req));
  return NextResponse.json({ id: u.id });
});
