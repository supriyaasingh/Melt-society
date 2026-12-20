import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { assertSameOrigin, ipHash, readJson, route } from "@/lib/request";
import { id as idSchema, messageUpdateSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";

export const PATCH = route<{ params: Promise<{ id: string }> }>(async (req, ctx) => {
  assertSameOrigin(req);
  const admin = await requireAdminApi("manageMessages");
  const id = idSchema.parse((await ctx.params).id);
  const { status } = await readJson(req, messageUpdateSchema, 200);
  await prisma.contactMessage.update({ where: { id }, data: { status } });
  await audit(admin.id, "contactMessage.update", "contactMessage", id, { status }, ipHash(req));
  return NextResponse.json({ ok: true });
});
