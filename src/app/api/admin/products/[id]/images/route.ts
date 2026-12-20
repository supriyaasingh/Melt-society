import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { assertSameOrigin, enforceRateLimit, HttpError, ipHash, route } from "@/lib/request";
import { id as idSchema } from "@/lib/validation";
import { MAX_UPLOAD_BYTES, saveImageUpload } from "@/lib/uploads";
import { audit } from "@/lib/audit";

type Ctx = { params: Promise<{ id: string }> };

export const POST = route<Ctx>(async (req, ctx) => {
  assertSameOrigin(req);
  const admin = await requireAdminApi("manageProducts");
  await enforceRateLimit(req, "upload", 30, 600);
  const id = idSchema.parse((await ctx.params).id);
  const product = await prisma.product.findUnique({ where: { id }, select: { id: true, name: true } });
  if (!product) throw new HttpError(404, "Product not found");
  if (Number(req.headers.get("content-length") || 0) > MAX_UPLOAD_BYTES + 100_000) throw new HttpError(413, "Images must be 5 MB or smaller");
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "No file uploaded");
  const alt = String(form.get("alt") || product.name).slice(0, 200);
  const saved = await saveImageUpload(file);
  const count = await prisma.productImage.count({ where: { productId: id } });
  const img = await prisma.productImage.create({ data: { productId: id, url: saved.url, altText: alt, width: saved.width, height: saved.height, sortOrder: count } });
  await audit(admin.id, "product.image.add", "product", id, { imageId: img.id }, ipHash(req));
  return NextResponse.json({ id: img.id, url: img.url });
});

export const DELETE = route<Ctx>(async (req, ctx) => {
  assertSameOrigin(req);
  const admin = await requireAdminApi("manageProducts");
  const id = idSchema.parse((await ctx.params).id);
  const imageId = idSchema.parse(req.nextUrl.searchParams.get("imageId"));
  const r = await prisma.productImage.deleteMany({ where: { id: imageId, productId: id } });
  if (!r.count) throw new HttpError(404, "Image not found");
  await audit(admin.id, "product.image.delete", "product", id, { imageId }, ipHash(req));
  return NextResponse.json({ ok: true });
});
