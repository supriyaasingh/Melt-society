import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { assertSameOrigin, enforceRateLimit, HttpError, ipHash, route } from "@/lib/request";
import { id as idSchema } from "@/lib/validation";
import { saveImageUpload } from "@/lib/uploads";
import { audit } from "@/lib/audit";

export const POST = route<{ params: Promise<{ id: string }> }>(async (req, ctx) => {
  assertSameOrigin(req);
  const admin = await requireAdminApi("manageFounders");
  await enforceRateLimit(req, "upload", 30, 600);
  const id = idSchema.parse((await ctx.params).id);
  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) throw new HttpError(400, "No file uploaded");
  const saved = await saveImageUpload(file);
  await prisma.founderProfile.update({ where: { id }, data: { photoUrl: saved.url } });
  await audit(admin.id, "founder.photo", "founder_profile", id, undefined, ipHash(req));
  return NextResponse.json({ url: saved.url });
});
