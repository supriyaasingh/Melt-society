import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ProductForm } from "@/components/admin/ProductForm";
import { ImageManager } from "@/components/admin/ImageManager";

export const metadata = { title: "Edit product" };

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("manageProducts");
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  const [p, categories] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      include: {
        variants: { orderBy: { sortOrder: "asc" }, include: { inventory: true } },
        ingredients: { orderBy: { sortOrder: "asc" }, include: { ingredient: true } },
        images: { orderBy: { sortOrder: "asc" } },
      },
    }),
    prisma.productCategory.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!p) notFound();
  const initial = {
    name: p.name, slug: p.slug, categoryId: p.categoryId, shortDescription: p.shortDescription, description: p.description,
    pricePaise: p.pricePaise, allergenInfo: p.allergenInfo ?? "", servingInstructions: p.servingInstructions ?? "", preparationSteps: p.preparationSteps ?? "",
    netWeight: p.netWeight ?? "", shelfLife: p.shelfLife ?? "", status: p.status, isFeatured: p.isFeatured, isDemo: p.isDemo,
    artVariant: p.artVariant, accentColor: p.accentColor, sortOrder: p.sortOrder,
    ingredients: p.ingredients.filter((i) => !i.ingredient.isAllergen).map((i) => i.ingredient.name),
    allergens: p.ingredients.filter((i) => i.ingredient.isAllergen).map((i) => i.ingredient.name),
    variants: p.variants.map((v) => ({ id: v.id, name: v.name, sku: v.sku, priceOverridePaise: v.priceOverridePaise, swatchColor: v.swatchColor, isActive: v.isActive, stock: v.inventory?.quantity ?? 0, lowStockThreshold: v.inventory?.lowStockThreshold ?? 5 })),
  };
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-semibold">Edit: {p.name}</h1>
      <ImageManager productId={p.id} images={p.images.map((i) => ({ id: i.id, url: i.url, altText: i.altText }))} />
      <ProductForm categories={categories} productId={p.id} initial={initial} />
    </div>
  );
}
