/**
 * Base seed — safe to run in every environment (idempotent).
 * Creates categories, founder profiles, default settings and PLACEHOLDER products.
 * Placeholder products are flagged is_demo=true, have NO price (shown as "Price at launch"),
 * NO ingredients and zero stock. Edit them in /admin/products before launch.
 */
import { scriptClient } from "./script-client";
import { categories, products, founders } from "../src/content/catalogue-seed";

const prisma = scriptClient();

async function main() {
  for (const [i, c] of categories.entries()) {
    await prisma.productCategory.upsert({
      where: { slug: c.slug },
      create: { ...c, sortOrder: i + 1 },
      update: {},
    });
  }

  for (const [i, p] of products.entries()) {
    const existing = await prisma.product.findUnique({ where: { slug: p.slug } });
    if (existing) continue; // never overwrite edits made in the admin dashboard
    const category = await prisma.productCategory.findUniqueOrThrow({ where: { slug: p.category } });
    await prisma.product.create({
      data: {
        slug: p.slug,
        name: p.name,
        categoryId: category.id,
        shortDescription: p.short,
        description: p.description,
        pricePaise: null,
        allergenInfo: null,
        servingInstructions: p.serving ?? null,
        preparationSteps: p.steps ?? null,
        status: "ACTIVE",
        isFeatured: Boolean(p.featured),
        isDemo: true,
        artVariant: p.art,
        accentColor: p.accent,
        sortOrder: i + 1,
        variants: {
          create: p.variants.map((v, j) => ({
            name: v.name,
            sku: v.sku,
            swatchColor: v.swatch,
            sortOrder: j,
            inventory: { create: { quantity: 0, lowStockThreshold: 5 } },
          })),
        },
      },
    });
  }

  for (const f of founders) {
    await prisma.founderProfile.upsert({
      where: { slug: f.slug },
      create: { ...f, roleTitle: "Co-founder", phone: null, privateEmail: null },
      update: {},
    });
  }

  console.log("✔ Seed complete: categories, founders and placeholder products (prices/ingredients left for the admin to fill in).");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
