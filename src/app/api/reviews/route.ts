import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { assertSameOrigin, enforceRateLimit, HttpError, readJson, route } from "@/lib/request";
import { reviewSchema } from "@/lib/validation";

/** Reviews are held for moderation (status PENDING) before appearing publicly. */
export const POST = route(async (req) => {
  assertSameOrigin(req);
  await enforceRateLimit(req, "review", 3, 3600);
  const input = await readJson(req, reviewSchema, 4000);
  if (input.website) return NextResponse.json({ ok: true });
  const product = await prisma.product.findFirst({ where: { id: input.productId, status: "ACTIVE" }, select: { id: true } });
  if (!product) throw new HttpError(404, "Product not found");
  await prisma.customerReview.create({
    data: { productId: product.id, authorName: input.authorName, rating: input.rating, title: input.title ?? null, body: input.body },
  });
  return NextResponse.json({ ok: true });
});
