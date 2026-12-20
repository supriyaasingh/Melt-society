import "server-only";
import { cache } from "react";
import { prisma, isDatabaseConfigured } from "./db";
import { readOr } from "./safe-read";
import { fallbackCategories, fallbackProducts, fallbackProductDetail, fallbackFounders, fallbackPreorderable } from "./fallback";
import type { Prisma } from "@/generated/prisma/client";

export type Availability = "in_stock" | "low_stock" | "out_of_stock" | "coming_soon";

export function variantAvailability(
  pricePaise: number | null,
  stock: number | null | undefined,
  threshold: number | null | undefined,
): Availability {
  if (pricePaise == null) return "coming_soon";
  const q = stock ?? 0;
  if (q <= 0) return "out_of_stock";
  if (q <= (threshold ?? 5)) return "low_stock";
  return "in_stock";
}

const productInclude = {
  category: { select: { slug: true, name: true } },
  images: { orderBy: { sortOrder: "asc" }, select: { url: true, altText: true, width: true, height: true } },
  variants: {
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      name: true,
      priceOverridePaise: true,
      swatchColor: true,
      inventory: { select: { quantity: true, lowStockThreshold: true } },
    },
  },
} satisfies Prisma.ProductInclude;

type RawProduct = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

/** Shape sent to the browser. Exact stock counts are NOT exposed. */
export type PublicProduct = ReturnType<typeof toPublic>;

function toPublic(p: RawProduct) {
  const variants = p.variants.map((v) => {
    const price = v.priceOverridePaise ?? p.pricePaise;
    return {
      id: v.id,
      name: v.name,
      swatchColor: v.swatchColor,
      pricePaise: price,
      availability: variantAvailability(price, v.inventory?.quantity, v.inventory?.lowStockThreshold),
    };
  });
  const prices = variants.map((v) => v.pricePaise).filter((x): x is number => x != null);
  const order: Availability[] = ["in_stock", "low_stock", "out_of_stock", "coming_soon"];
  const availability =
    variants.length === 0
      ? ("coming_soon" as Availability)
      : variants.map((v) => v.availability).sort((a, b) => order.indexOf(a) - order.indexOf(b))[0];
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    shortDescription: p.shortDescription,
    description: p.description,
    category: p.category,
    fromPricePaise: prices.length ? Math.min(...prices) : null,
    availability,
    artVariant: p.artVariant,
    accentColor: p.accentColor,
    isFeatured: p.isFeatured,
    image: (p.images[0] ?? null) as RawProduct["images"][number] | null,
    images: p.images,
    variants,
  };
}

export const getCategories = cache(async () =>
  !isDatabaseConfigured()
    ? fallbackCategories
    : readOr("categories", [], () =>
        prisma.productCategory.findMany({
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
          select: { id: true, slug: true, name: true, tagline: true, description: true, artVariant: true },
        }),
      ),
);

export type ProductQuery = { category?: string; q?: string; sort?: string; available?: boolean };

export async function getProducts(query: ProductQuery = {}) {
  const where: Prisma.ProductWhereInput = { status: "ACTIVE" };
  if (query.category) where.category = { slug: query.category };
  const q = query.q?.trim().slice(0, 80);
  if (q) {
    where.OR = [
      { name: { contains: q } },
      { shortDescription: { contains: q } },
      { variants: { some: { name: { contains: q }, isActive: true } } },
    ];
  }
  let list: PublicProduct[];
  if (!isDatabaseConfigured()) {
    const needle = q?.toLowerCase();
    list = [...fallbackProducts]
      .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured))
      .filter((p) => !query.category || p.category.slug === query.category)
      .filter((p) => !needle || p.name.toLowerCase().includes(needle) || (p.shortDescription ?? "").toLowerCase().includes(needle) || p.variants.some((v) => v.name.toLowerCase().includes(needle)));
  } else {
    const rows = await readOr("products", [] as RawProduct[], () =>
      prisma.product.findMany({
        where,
        include: productInclude,
        orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }, { id: "asc" }],
        take: 100,
      }),
    );
    list = rows.map(toPublic);
  }
  if (query.available) list = list.filter((p) => p.availability === "in_stock" || p.availability === "low_stock");
  if (query.sort === "price-asc" || query.sort === "price-desc") {
    const dir = query.sort === "price-asc" ? 1 : -1;
    list.sort((a, b) => {
      if (a.fromPricePaise == null) return 1;
      if (b.fromPricePaise == null) return -1;
      return (a.fromPricePaise - b.fromPricePaise) * dir;
    });
  } else if (query.sort === "name") {
    list.sort((a, b) => a.name.localeCompare(b.name));
  }
  return list;
}

export const getFeaturedProducts = cache(async () => (await getProducts()).slice(0, 6));

export const getProductBySlug = cache(async (slug: string) => {
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return null;
  if (!isDatabaseConfigured()) return fallbackProductDetail(slug);
  const p = await prisma.product.findFirst({
    where: { slug, status: "ACTIVE" },
    include: {
      ...productInclude,
      ingredients: { orderBy: { sortOrder: "asc" }, select: { ingredient: { select: { name: true, isAllergen: true } } } },
      reviews: {
        where: { status: "APPROVED" },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: { id: true, authorName: true, rating: true, title: true, body: true, createdAt: true },
      },
    },
  });
  if (!p) return null;
  return {
    ...toPublic(p),
    allergenInfo: p.allergenInfo,
    servingInstructions: p.servingInstructions,
    preparationSteps: p.preparationSteps,
    netWeight: p.netWeight,
    shelfLife: p.shelfLife,
    ingredients: p.ingredients.map((i) => i.ingredient),
    reviews: p.reviews,
  };
});

/** Public founder fields only — phone/privateEmail are never selected here. */
export const getPublicFounders = cache(async () =>
  !isDatabaseConfigured()
    ? fallbackFounders
    : readOr("founders", [], () =>
        prisma.founderProfile.findMany({
          where: { isVisible: true },
          orderBy: { sortOrder: "asc" },
          select: { slug: true, name: true, roleTitle: true, bio: true, funFact: true, favourite: true, photoUrl: true },
        }),
      ),
);

export const getPreorderableProducts = cache(async () =>
  !isDatabaseConfigured()
    ? fallbackPreorderable
    : readOr("preorderable products", [], () =>
        prisma.product.findMany({
          where: { status: "ACTIVE" },
          orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
          select: { id: true, name: true, artVariant: true, accentColor: true, category: { select: { name: true } } },
        }),
      ),
);
