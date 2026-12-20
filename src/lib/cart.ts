import "server-only";
import { cookies } from "next/headers";
import { prisma } from "./db";
import { keyedHash, randomToken } from "./crypto";
import { HttpError } from "./request";
import { getSettings } from "./settings";
import { shippingFor } from "./money";

export const CART_COOKIE = process.env.NODE_ENV === "production" ? "__Host-ms_cart" : "ms_cart";
const CART_TTL_DAYS = 30;

async function cartTokenHash(): Promise<string | null> {
  const token = (await cookies()).get(CART_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  return keyedHash(`cart:${token}`);
}

export async function findCart() {
  const hash = await cartTokenHash();
  if (!hash) return null;
  const cart = await prisma.cart.findUnique({ where: { tokenHash: hash } });
  if (!cart || cart.expiresAt < new Date()) return null;
  return cart;
}

async function getOrCreateCart() {
  const existing = await findCart();
  if (existing) return existing;
  const token = randomToken(24);
  const cart = await prisma.cart.create({
    data: { tokenHash: keyedHash(`cart:${token}`), expiresAt: new Date(Date.now() + CART_TTL_DAYS * 864e5) },
  });
  (await cookies()).set(CART_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: CART_TTL_DAYS * 86400,
  });
  return cart;
}

/** Load a purchasable variant with its live price & stock. Prices always come from the DB. */
async function loadVariant(variantId: number) {
  const v = await prisma.productVariant.findUnique({
    where: { id: variantId },
    include: { product: { select: { id: true, status: true, pricePaise: true } }, inventory: true },
  });
  if (!v || !v.isActive || v.product.status !== "ACTIVE") throw new HttpError(404, "That product isn't available");
  const price = v.priceOverridePaise ?? v.product.pricePaise;
  if (price == null) throw new HttpError(409, "This product isn't on sale yet — join the pre-order list instead!");
  return { variant: v, price, stock: v.inventory?.quantity ?? 0 };
}

export async function addToCart(variantId: number, quantity: number) {
  const settings = await getSettings();
  if (!settings.ordersEnabled) throw new HttpError(409, "Ordering opens at launch — join the pre-order list instead!");
  const { stock } = await loadVariant(variantId);
  if (stock <= 0) throw new HttpError(409, "Sorry, that flavour just sold out");
  const cart = await getOrCreateCart();
  const existing = await prisma.cartItem.findUnique({ where: { cartId_variantId: { cartId: cart.id, variantId } } });
  const max = Math.min(settings.maxQuantityPerItem, stock);
  const next = Math.min((existing?.quantity ?? 0) + quantity, max);
  await prisma.cartItem.upsert({
    where: { cartId_variantId: { cartId: cart.id, variantId } },
    create: { cartId: cart.id, variantId, quantity: next },
    update: { quantity: next },
  });
  await prisma.cart.update({ where: { id: cart.id }, data: { expiresAt: new Date(Date.now() + CART_TTL_DAYS * 864e5) } });
  return { capped: next < (existing?.quantity ?? 0) + quantity, max };
}

export async function updateCartItem(variantId: number, quantity: number) {
  const cart = await findCart();
  if (!cart) throw new HttpError(404, "Your cart is empty");
  if (quantity <= 0) {
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id, variantId } });
    return;
  }
  const settings = await getSettings();
  const { stock } = await loadVariant(variantId);
  const q = Math.min(quantity, settings.maxQuantityPerItem, Math.max(stock, 0));
  if (q <= 0) {
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id, variantId } });
    return;
  }
  await prisma.cartItem.updateMany({ where: { cartId: cart.id, variantId }, data: { quantity: q } });
}

export type CartView = Awaited<ReturnType<typeof getCartView>>;

/** Priced cart computed entirely on the server from current DB prices. */
export async function getCartView() {
  const settings = await getSettings();
  const cart = await findCart();
  const rows = cart
    ? await prisma.cartItem.findMany({
        where: { cartId: cart.id },
        orderBy: { createdAt: "asc" },
        include: {
          variant: {
            include: {
              inventory: true,
              product: {
                select: {
                  id: true,
                  slug: true,
                  name: true,
                  status: true,
                  pricePaise: true,
                  artVariant: true,
                  accentColor: true,
                  images: { take: 1, orderBy: { sortOrder: "asc" }, select: { url: true, altText: true } },
                },
              },
            },
          },
        },
      })
    : [];
  const items = rows.map((r) => {
    const price = r.variant.priceOverridePaise ?? r.variant.product.pricePaise;
    const stock = r.variant.inventory?.quantity ?? 0;
    const purchasable = price != null && r.variant.isActive && r.variant.product.status === "ACTIVE" && stock > 0;
    const quantity = Math.min(r.quantity, Math.max(stock, 0));
    return {
      variantId: r.variantId,
      productId: r.variant.product.id,
      slug: r.variant.product.slug,
      name: r.variant.product.name,
      variantName: r.variant.name,
      artVariant: r.variant.product.artVariant,
      accentColor: r.variant.product.accentColor,
      image: r.variant.product.images[0] ?? null,
      unitPricePaise: price ?? 0,
      quantity: purchasable ? quantity : 0,
      requestedQuantity: r.quantity,
      lineTotalPaise: purchasable ? (price ?? 0) * quantity : 0,
      purchasable,
      issue: !purchasable ? (stock <= 0 ? "Sold out" : "No longer available") : quantity < r.quantity ? `Only ${quantity} available` : null,
    };
  });
  const subtotalPaise = items.reduce((s, i) => s + i.lineTotalPaise, 0);
  const shippingPaise = shippingFor(subtotalPaise, settings.shippingFeePaise, settings.freeShippingThresholdPaise);
  return {
    items,
    count: items.reduce((s, i) => s + i.quantity, 0),
    subtotalPaise,
    shippingPaise,
    totalPaise: subtotalPaise + shippingPaise,
    freeShippingThresholdPaise: settings.freeShippingThresholdPaise,
    ordersEnabled: settings.ordersEnabled,
    maxQuantityPerItem: settings.maxQuantityPerItem,
  };
}
