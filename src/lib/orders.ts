import "server-only";
import { prisma, isDatabaseConfigured } from "./db";
import { keyedHash, randomReference, randomToken, safeEqual } from "./crypto";
import { HttpError } from "./request";
import { getSettings } from "./settings";
import { shippingFor } from "./money";
import { razorpayConfigured } from "./razorpay";
import type { CheckoutInput } from "./validation";
import type { PaymentMethod } from "@/generated/prisma/client";

export async function availablePaymentMethods(): Promise<PaymentMethod[]> {
  if (!isDatabaseConfigured()) return []; // never offer payment without somewhere to record the order
  const s = await getSettings();
  const m: PaymentMethod[] = [];
  if (razorpayConfigured()) m.push("RAZORPAY");
  if (s.codEnabled) m.push("COD");
  if (s.manualPaymentEnabled) m.push("MANUAL");
  return m;
}

class StockError extends Error {}

/**
 * Create an order from the server-side cart.
 *  - Prices and totals are recomputed from the database (client totals are ignored).
 *  - Stock is decremented atomically with a conditional UPDATE so we never oversell.
 *  - The order starts PENDING / payment PENDING. Online payment is confirmed only
 *    by a verified Razorpay signature or webhook.
 */
export async function createOrderFromCart(cartId: number, input: CheckoutInput) {
  const settings = await getSettings();
  if (!settings.ordersEnabled) throw new HttpError(409, "We're not taking orders yet — join the pre-order list!");
  const methods = await availablePaymentMethods();
  if (!methods.includes(input.paymentMethod)) throw new HttpError(422, "That payment method isn't available right now");

  const accessToken = randomToken(24);

  try {
    return await prisma.$transaction(async (tx) => {
      const items = await tx.cartItem.findMany({
        where: { cartId },
        include: { variant: { include: { product: true } } },
      });
      if (items.length === 0) throw new HttpError(409, "Your cart is empty");

      const lines = items.map((it) => {
        const v = it.variant;
        const price = v.priceOverridePaise ?? v.product.pricePaise;
        if (!v.isActive || v.product.status !== "ACTIVE" || price == null) {
          throw new HttpError(409, `${v.product.name} (${v.name}) is no longer available — please update your cart`);
        }
        if (it.quantity < 1 || it.quantity > settings.maxQuantityPerItem) throw new HttpError(422, "Invalid quantity in cart");
        return {
          productId: v.product.id,
          variantId: v.id,
          productName: v.product.name,
          variantName: v.name,
          unitPricePaise: price,
          quantity: it.quantity,
          lineTotalPaise: price * it.quantity,
        };
      });

      for (const l of lines) {
        const res = await tx.inventory.updateMany({
          where: { variantId: l.variantId, quantity: { gte: l.quantity } },
          data: { quantity: { decrement: l.quantity } },
        });
        if (res.count !== 1) throw new StockError(`${l.productName} (${l.variantName})`);
      }

      const subtotalPaise = lines.reduce((s, l) => s + l.lineTotalPaise, 0);
      const shippingPaise = shippingFor(subtotalPaise, settings.shippingFeePaise, settings.freeShippingThresholdPaise);
      const totalPaise = subtotalPaise + shippingPaise;

      // Link to (or create) a customer record. Existing customer details are not overwritten by guests.
      const user = await tx.user.upsert({
        where: { email: input.email },
        create: {
          email: input.email,
          name: input.name,
          phone: input.phone,
          marketingConsent: input.marketingConsent,
          consentAt: input.marketingConsent ? new Date() : null,
        },
        update: input.marketingConsent ? { marketingConsent: true, consentAt: new Date() } : {},
      });

      let orderNumber = randomReference("MS");
      for (let i = 0; i < 5 && (await tx.order.findUnique({ where: { orderNumber }, select: { id: true } })); i++) {
        orderNumber = randomReference("MS");
      }

      const order = await tx.order.create({
        data: {
          orderNumber,
          accessTokenHash: keyedHash(`order:${accessToken}`),
          userId: user.id,
          customerName: input.name,
          customerEmail: input.email,
          customerPhone: input.phone,
          addressLine1: input.addressLine1,
          addressLine2: input.addressLine2 ?? null,
          city: input.city,
          state: input.state,
          pincode: input.pincode,
          notes: input.notes ?? null,
          subtotalPaise,
          shippingPaise,
          totalPaise,
          paymentMethod: input.paymentMethod,
          status: "PENDING",
          paymentStatus: "PENDING",
          items: { create: lines },
          payments: { create: { method: input.paymentMethod, amountPaise: totalPaise, status: "PENDING" } },
        },
        include: { payments: true },
      });

      await tx.cartItem.deleteMany({ where: { cartId } });
      return { order, accessToken };
    });
  } catch (e) {
    if (e instanceof StockError) throw new HttpError(409, `Sorry — ${e.message} just sold out or has fewer left. Please update your cart.`);
    throw e;
  }
}

/** Return stock to inventory when an order is cancelled (idempotent per status change). */
export async function restockOrder(orderId: number) {
  const items = await prisma.orderItem.findMany({ where: { orderId, variantId: { not: null } } });
  await prisma.$transaction(
    items.map((i) =>
      prisma.inventory.updateMany({ where: { variantId: i.variantId! }, data: { quantity: { increment: i.quantity } } }),
    ),
  );
}

export async function findOrderForCustomer(orderNumber: string, token: string) {
  if (!/^MS-[A-Z2-9]{7}$/.test(orderNumber) || !token || token.length > 100) return null;
  if (!isDatabaseConfigured()) return null;
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { items: true },
  });
  if (!order || !safeEqual(order.accessTokenHash, keyedHash(`order:${token}`))) return null;
  return order;
}
