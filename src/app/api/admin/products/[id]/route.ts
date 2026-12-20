import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { assertSameOrigin, HttpError, ipHash, readJson, route } from "@/lib/request";
import { id as idSchema, productInputSchema } from "@/lib/validation";
import { saveProduct } from "@/lib/admin-products";
import { audit } from "@/lib/audit";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route<Ctx>(async (req, ctx) => {
  assertSameOrigin(req);
  const admin = await requireAdminApi("manageProducts");
  const id = idSchema.parse((await ctx.params).id);
  if (!(await prisma.product.findUnique({ where: { id }, select: { id: true } }))) throw new HttpError(404, "Product not found");
  const input = await readJson(req, productInputSchema, 64_000);
  await saveProduct(input, id);
  await audit(admin.id, "product.update", "product", id, { name: input.name, pricePaise: input.pricePaise, status: input.status }, ipHash(req));
  return NextResponse.json({ ok: true });
});

/** Deletes a product that has never been ordered; otherwise archives it (order history must be kept). */
export const DELETE = route<Ctx>(async (req, ctx) => {
  assertSameOrigin(req);
  const admin = await requireAdminApi("manageProducts");
  const id = idSchema.parse((await ctx.params).id);
  const used = await prisma.orderItem.count({ where: { productId: id } });
  if (used > 0) {
    await prisma.product.update({ where: { id }, data: { status: "ARCHIVED", isFeatured: false } });
    await audit(admin.id, "product.archive", "product", id, undefined, ipHash(req));
    return NextResponse.json({ archived: true });
  }
  await prisma.product.delete({ where: { id } });
  await audit(admin.id, "product.delete", "product", id, undefined, ipHash(req));
  return NextResponse.json({ deleted: true });
});
