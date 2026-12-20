/**
 * LOCAL DEMO DATA ONLY — never run in production.
 * Gives the placeholder products demo prices & stock and switches on ordering + COD,
 * so the cart/checkout flow can be tested end-to-end. Everything touched stays is_demo=true.
 */
import { scriptClient } from "./script-client";

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to load demo data in production.");
  process.exit(1);
}

const prisma = scriptClient();

// Clearly-fake round numbers for testing only. NOT real prices.
const DEMO_PRICES: Record<string, number> = {
  "the-classic-melt": 19900,
  "strawberry-crush-bomb": 21900,
  "midnight-mocha": 22900,
  "espresso-wake-up": 22900,
  "the-dark-side": 29900,
  "dark-bark-crunch": 34900,
  "the-melt-box": 79900,
  "love-in-a-mug": 49900,
};

async function main() {
  for (const [slug, price] of Object.entries(DEMO_PRICES)) {
    const p = await prisma.product.findUnique({ where: { slug }, include: { variants: true } });
    if (!p || !p.isDemo) continue;
    await prisma.product.update({ where: { id: p.id }, data: { pricePaise: price } });
    for (const v of p.variants) {
      await prisma.inventory.upsert({
        where: { variantId: v.id },
        create: { variantId: v.id, quantity: 25 },
        update: { quantity: 25 },
      });
    }
  }
  const settings: Record<string, unknown> = {
    ordersEnabled: true,
    codEnabled: true,
    shippingFeePaise: 4900,
    freeShippingThresholdPaise: 99900,
  };
  for (const [key, value] of Object.entries(settings)) {
    await prisma.siteSetting.upsert({ where: { key }, create: { key, value: value as never }, update: { value: value as never } });
  }
  console.log("✔ Demo prices/stock loaded and ordering + COD enabled (LOCAL TESTING ONLY).");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
