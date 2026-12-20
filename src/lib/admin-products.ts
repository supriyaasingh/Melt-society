import "server-only";
import { prisma } from "./db";
import { HttpError } from "./request";
import type { ProductInput } from "./validation";
import { Prisma } from "@/generated/prisma/client";

/** Create or fully update a product with its variants, stock and ingredients in one transaction. */
export async function saveProduct(input: ProductInput, id?: number) {
  const category = await prisma.productCategory.findUnique({ where: { id: input.categoryId } });
  if (!category) throw new HttpError(422, "Choose a valid category", { fields: { categoryId: "Choose a valid category" } });
  const skus = input.variants.map((v) => v.sku.toUpperCase());
  if (new Set(skus).size !== skus.length) throw new HttpError(422, "Each flavour needs a unique SKU");

  try {
    return await prisma.$transaction(async (tx) => {
      const data = {
        name: input.name,
        slug: input.slug,
        categoryId: input.categoryId,
        shortDescription: input.shortDescription,
        description: input.description,
        pricePaise: input.pricePaise,
        allergenInfo: input.allergenInfo ?? null,
        servingInstructions: input.servingInstructions ?? null,
        preparationSteps: input.preparationSteps ?? null,
        netWeight: input.netWeight ?? null,
        shelfLife: input.shelfLife ?? null,
        status: input.status,
        isFeatured: input.isFeatured,
        isDemo: input.isDemo,
        artVariant: input.artVariant,
        accentColor: input.accentColor,
        sortOrder: input.sortOrder,
      };
      const product = id ? await tx.product.update({ where: { id }, data }) : await tx.product.create({ data });

      // Variants
      const existing = await tx.productVariant.findMany({ where: { productId: product.id }, select: { id: true } });
      const keep = new Set<number>();
      for (const [i, v] of input.variants.entries()) {
        const vdata = { name: v.name, sku: v.sku.toUpperCase(), priceOverridePaise: v.priceOverridePaise, swatchColor: v.swatchColor, isActive: v.isActive, sortOrder: i };
        let variantId: number;
        if (v.id && existing.some((e) => e.id === v.id)) {
          await tx.productVariant.update({ where: { id: v.id }, data: vdata });
          variantId = v.id;
        } else {
          variantId = (await tx.productVariant.create({ data: { ...vdata, productId: product.id } })).id;
        }
        keep.add(variantId);
        await tx.inventory.upsert({
          where: { variantId },
          create: { variantId, quantity: v.stock, lowStockThreshold: v.lowStockThreshold },
          update: { quantity: v.stock, lowStockThreshold: v.lowStockThreshold },
        });
      }
      const remove = existing.filter((e) => !keep.has(e.id)).map((e) => e.id);
      if (remove.length) await tx.productVariant.deleteMany({ where: { id: { in: remove } } });

      // Ingredients & allergens (normalised into the ingredients table)
      const allergenSet = new Set(input.allergens.map((a) => a.toLowerCase()));
      const names = [...new Map([...input.ingredients, ...input.allergens].map((n) => [n.toLowerCase(), n])).values()];
      await tx.productIngredient.deleteMany({ where: { productId: product.id } });
      for (const [i, name] of names.entries()) {
        const ing = await tx.ingredient.upsert({
          where: { name },
          create: { name, isAllergen: allergenSet.has(name.toLowerCase()) },
          update: allergenSet.has(name.toLowerCase()) ? { isAllergen: true } : {},
        });
        await tx.productIngredient.create({ data: { productId: product.id, ingredientId: ing.id, sortOrder: i } });
      }
      return product;
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      throw new HttpError(409, "That slug or SKU is already used by another product");
    }
    throw e;
  }
}
