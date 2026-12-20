import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { assertSameOrigin, ipHash, readJson, route } from "@/lib/request";
import { id as idSchema, preorderUpdateSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";

export const PATCH = route<{ params: Promise<{ id: string }> }>(async (req, ctx) => {
  assertSameOrigin(req);
  const admin = await requireAdminApi("updatePreorders");
  const id = idSchema.parse((await ctx.params).id);
  const { status } = await readJson(req, preorderUpdateSchema, 200);
  await prisma.preorder.update({ where: { id }, data: { status } });
  await audit(admin.id, "preorder.update", "preorder", id, { status }, ipHash(req));
  return NextResponse.json({ ok: true });
});
