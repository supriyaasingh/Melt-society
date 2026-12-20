import { NextResponse } from "next/server";
import { addToCart, getCartView, updateCartItem } from "@/lib/cart";
import { assertSameOrigin, enforceRateLimit, readJson, route } from "@/lib/request";
import { cartAddSchema, cartUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export const GET = route(async () => NextResponse.json(await getCartView(), { headers: { "Cache-Control": "no-store" } }));

export const POST = route(async (req) => {
  assertSameOrigin(req);
  await enforceRateLimit(req, "cart", 60, 60);
  const { variantId, quantity } = await readJson(req, cartAddSchema, 1000);
  const r = await addToCart(variantId, quantity);
  const view = await getCartView();
  return NextResponse.json({ ...view, notice: r.capped ? `Max ${r.max} per order for this one — added what we could!` : undefined });
});

export const PATCH = route(async (req) => {
  assertSameOrigin(req);
  await enforceRateLimit(req, "cart", 60, 60);
  const { variantId, quantity } = await readJson(req, cartUpdateSchema, 1000);
  await updateCartItem(variantId, quantity);
  return NextResponse.json(await getCartView());
});
