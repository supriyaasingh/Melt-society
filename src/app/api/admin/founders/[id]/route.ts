import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { assertSameOrigin, HttpError, ipHash, readJson, route } from "@/lib/request";
import { founderUpdateSchema, id as idSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";

export const PATCH = route<{ params: Promise<{ id: string }> }>(async (req, ctx) => {
  assertSameOrigin(req);
  const admin = await requireAdminApi("manageFounders");
  const id = idSchema.parse((await ctx.params).id);
  const input = await readJson(req, founderUpdateSchema, 6000);
  const { phone, privateEmail, ...pub } = input;
  const touchesPrivate = phone !== undefined || privateEmail !== undefined;
  if (touchesPrivate && !can(admin.role, "viewFounderPrivate")) throw new HttpError(403, "Only owners can change private contact details");
  await prisma.founderProfile.update({
    where: { id },
    data: { ...pub, funFact: pub.funFact ?? null, favourite: pub.favourite ?? null, ...(touchesPrivate ? { phone: phone ?? null, privateEmail: privateEmail ?? null } : {}) },
  });
  // Never log the private values themselves.
  await audit(admin.id, "founder.update", "founder_profile", id, { privateFieldsChanged: touchesPrivate }, ipHash(req));
  return NextResponse.json({ ok: true });
});
