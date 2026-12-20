import "server-only";
import { categories, products, founders } from "@/content/catalogue-seed";
import type { Availability, PublicProduct } from "./catalogue";

/**
 * Read-only content used while no database is configured, so the public site
 * still shows the brand and the placeholder catalogue instead of an error page.
 * It is the same starter content as the database seed: no prices, no stock,
 * nothing can be ordered, pre-ordered or submitted (the APIs answer 503).
 */

const ids = new Map<string, number>(categories.map((c, i) => [c.slug, i + 1]));

export const fallbackCategories = categories.map((c, i) => ({
  id: i + 1,
  slug: c.slug,
  name: c.name,
  tagline: c.tagline as string | null,
  description: null as string | null,
  artVariant: c.artVariant,
}));

const coming: Availability = "coming_soon";

export const fallbackProducts: PublicProduct[] = products.map((p, i) => {
  const cat = categories.find((c) => c.slug === p.category)!;
  return {
    id: i + 1,
    slug: p.slug,
    name: p.name,
    shortDescription: p.short,
    description: p.description,
    category: { slug: cat.slug, name: cat.name },
    fromPricePaise: null,
    availability: coming,
    artVariant: p.art,
    accentColor: p.accent,
    isFeatured: Boolean(p.featured),
    image: null,
    images: [] as PublicProduct["images"],
    variants: p.variants.map((v, j) => ({
      id: (i + 1) * 100 + j,
      name: v.name,
      swatchColor: v.swatch,
      pricePaise: null,
      availability: coming,
    })),
  };
});

export function fallbackProductDetail(slug: string) {
  const i = products.findIndex((p) => p.slug === slug);
  if (i < 0) return null;
  const p = products[i];
  return {
    ...fallbackProducts[i],
    allergenInfo: null as string | null,
    servingInstructions: p.serving ?? null,
    preparationSteps: p.steps ?? null,
    netWeight: null as string | null,
    shelfLife: null as string | null,
    ingredients: [] as { name: string; isAllergen: boolean }[],
    reviews: [] as { id: number; authorName: string; rating: number; title: string | null; body: string; createdAt: Date }[],
  };
}

/** Public founder fields only (the seed has no private contact details). */
export const fallbackFounders = founders.map((f) => ({
  slug: f.slug,
  name: f.name,
  roleTitle: "Co-founder",
  bio: f.bio,
  funFact: null as string | null,
  favourite: null as string | null,
  photoUrl: f.photoUrl as string | null,
}));

export const fallbackPreorderable = fallbackProducts.map((p) => ({
  id: p.id,
  name: p.name,
  artVariant: p.artVariant,
  accentColor: p.accentColor,
  category: { name: p.category.name },
}));

export const fallbackCategoryId = (slug: string) => ids.get(slug);
