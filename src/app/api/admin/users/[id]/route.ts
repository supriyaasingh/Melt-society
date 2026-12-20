import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { assertSameOrigin, HttpError, ipHash, readJson, route } from "@/lib/request";
import { id as idSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";

const schema = z.object({ role: z.enum(["OWNER", "MANAGER", "STAFF"]).optional(), isActive: z.boolean().optional(), unlock: z.literal(true).optional() });

export const PATCH = route<{ params: Promise<{ id: string }> }>(async (req, ctx) => {
  assertSameOrigin(req);
  const admin = await requireAdminApi("manageAdmins");
  const id = idSchema.parse((await ctx.params).id);
  const body = await readJson(req, schema, 300);
  if (id === admin.id && (body.role || body.isActive === false)) throw new HttpError(400, "You can't change your own role or disable yourself");
  const target = await prisma.adminUser.findUnique({ where: { id } });
  if (!target) throw new HttpError(404, "User not found");
  if (target.role === "OWNER" && (body.role && body.role !== "OWNER" || body.isActive === false)) {
    const owners = await prisma.adminUser.count({ where: { role: "OWNER", isActive: true } });
    if (owners <= 1) throw new HttpError(400, "There must always be at least one active owner");
  }
  await prisma.adminUser.update({
    where: { id },
    data: { ...(body.role && { role: body.role }), ...(body.isActive !== undefined && { isActive: body.isActive }), ...(body.unlock && { lockedUntil: null, failedLoginAttempts: 0 }) },
  });
  if (body.isActive === false || body.role) await prisma.adminSession.deleteMany({ where: { adminUserId: id } }); // force re-login
  await audit(admin.id, "admin.update", "admin_user", id, body, ipHash(req));
  return NextResponse.json({ ok: true });
});
