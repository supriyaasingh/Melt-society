/**
 * Base seed — safe to run in every environment (idempotent).
 * Creates categories, founder profiles, default settings and PLACEHOLDER products.
 * Placeholder products are flagged is_demo=true, have NO price (shown as "Price at launch"),
 * NO ingredients and zero stock. Edit them in /admin/products before launch.
 */
import { scriptClient } from "./script-client";

const prisma = scriptClient();

const categories = [
  { slug: "hot-chocolate-bombs", name: "Hot Chocolate Bombs", tagline: "Drop. Pour. Watch it burst.", artVariant: "bomb" },
  { slug: "chocolate-coffee-bombs", name: "Chocolate Coffee Bombs", tagline: "Your morning coffee, but make it dramatic.", artVariant: "coffee" },
  { slug: "dark-chocolate-creations", name: "Dark Chocolate Creations", tagline: "Deep, bold and a little bit mysterious.", artVariant: "bar" },
  { slug: "special-editions", name: "Special Editions", tagline: "Limited drops. Gift-worthy boxes.", artVariant: "gift" },
  { slug: "seasonal-collections", name: "Seasonal Collections", tagline: "Flavours that come and go with the seasons.", artVariant: "strawberry" },
];

const BOMB_STEPS = [
  "Place one bomb in a large mug (it needs room to bloom!).",
  "Heat about 250 ml of milk until steaming hot — not boiling.",
  "Pour the hot milk slowly over the bomb and watch it crack open.",
  "Stir well until everything has melted, then sip and enjoy.",
].join("\n");

const COFFEE_STEPS = [
  "Place one coffee bomb in a large mug.",
  "Pour hot milk (or a mix of hot milk and hot water) slowly over the top.",
  "Let it melt for a few seconds, stir well and enjoy.",
].join("\n");

type SeedProduct = {
  slug: string;
  name: string;
  category: string;
  short: string;
  description: string;
  art: string;
  accent: string;
  featured?: boolean;
  steps?: string;
  serving?: string;
  variants: { name: string; sku: string; swatch: string }[];
};

const products: SeedProduct[] = [
  {
    slug: "the-classic-melt",
    name: "The Classic Melt",
    category: "hot-chocolate-bombs",
    short: "Our signature hot chocolate bomb. A chocolate shell with a surprise inside — just add hot milk.",
    description:
      "The one that started the obsession. A glossy chocolate sphere that cracks open in hot milk to release the good stuff hidden inside. Cosy nights, rainy days, or just a Tuesday — it fits every mood.",
    art: "bomb",
    accent: "#F6A6B5",
    featured: true,
    steps: BOMB_STEPS,
    serving: "Best enjoyed in a big mug with about 250 ml of hot milk. One bomb makes one serving.",
    variants: [
      { name: "Classic Milk", sku: "HCB-CLASSIC-MILK", swatch: "#8B5A3C" },
      { name: "Marshmallow Surprise", sku: "HCB-CLASSIC-MALLOW", swatch: "#F3E4D6" },
    ],
  },
  {
    slug: "strawberry-crush-bomb",
    name: "Strawberry Crush Bomb",
    category: "hot-chocolate-bombs",
    short: "Pink, playful and dangerously sippable. A hot chocolate bomb with a berry twist.",
    description: "For the ones who like their chocolate with a little drama and a lot of pink. Drop it, pour, and watch it bloom.",
    art: "bomb",
    accent: "#E07A90",
    featured: true,
    steps: BOMB_STEPS,
    serving: "One bomb + one big mug of hot milk = one very happy you.",
    variants: [
      { name: "Strawberry", sku: "HCB-STRAW", swatch: "#E07A90" },
      { name: "White & Pink", sku: "HCB-STRAW-WHITE", swatch: "#FBD0D8" },
    ],
  },
  {
    slug: "midnight-mocha",
    name: "Midnight Mocha",
    category: "chocolate-coffee-bombs",
    short: "Chocolate meets coffee in one melt-in-your-mug moment. Your new favourite wake-up call.",
    description: "A chocolate coffee bomb for slow mornings and late-night study sessions alike. Pour, melt, stir — instant café vibes at home.",
    art: "coffee",
    accent: "#C98245",
    featured: true,
    steps: COFFEE_STEPS,
    serving: "Use one bomb per mug. Adjust milk to taste for a stronger or creamier cup.",
    variants: [
      { name: "Mocha", sku: "CCB-MOCHA", swatch: "#4A2619" },
      { name: "Caramel Latte", sku: "CCB-CARAMEL", swatch: "#C98245" },
    ],
  },
  {
    slug: "espresso-wake-up",
    name: "Espresso Wake-Up",
    category: "chocolate-coffee-bombs",
    short: "Bold, dark and zero chill. For people who need their coffee to mean business.",
    description: "A stronger, darker take on our coffee bomb for the espresso lovers in the society.",
    art: "coffee",
    accent: "#9E5F2C",
    steps: COFFEE_STEPS,
    variants: [{ name: "Double Shot", sku: "CCB-ESPRESSO", swatch: "#2A1512" }],
  },
  {
    slug: "the-dark-side",
    name: "The Dark Side",
    category: "dark-chocolate-creations",
    short: "Rich dark chocolate for grown-up cravings. Snap it, share it (or don't).",
    description: "Deep, intense and unapologetically dark. Made for slow savouring and late-night cravings.",
    art: "bar",
    accent: "#C98245",
    featured: true,
    serving: "Store in a cool, dry place away from sunlight. Let it come to room temperature for the best snap and flavour.",
    variants: [
      { name: "Classic Dark", sku: "DCC-DARK", swatch: "#2A1512" },
      { name: "Dark & Orange", sku: "DCC-ORANGE", swatch: "#E0A46E" },
    ],
  },
  {
    slug: "dark-bark-crunch",
    name: "Dark Bark Crunch",
    category: "dark-chocolate-creations",
    short: "Shards of dark chocolate loaded with crunchy toppings. Snackable art.",
    description: "Hand-broken shards of dark chocolate scattered with toppings. Every piece is a little different.",
    art: "bar",
    accent: "#F6A6B5",
    variants: [{ name: "Signature Mix", sku: "DCC-BARK", swatch: "#5A3022" }],
  },
  {
    slug: "the-melt-box",
    name: "The Melt Box",
    category: "special-editions",
    short: "A gift box of our favourites. Birthdays, thank-yous, apologies — it says it all.",
    description: "A curated box of Melt Society favourites, wrapped up and ready to make someone's day.",
    art: "gift",
    accent: "#F6A6B5",
    featured: true,
    variants: [
      { name: "Box of 4", sku: "SPE-BOX-4", swatch: "#F6A6B5" },
      { name: "Box of 6", sku: "SPE-BOX-6", swatch: "#C98245" },
    ],
  },
  {
    slug: "love-in-a-mug",
    name: "Love in a Mug",
    category: "seasonal-collections",
    short: "Our seasonal drop — chocolate-dipped happiness that's only around for a little while.",
    description: "A limited seasonal collection. When it's gone, it's gone (until next season).",
    art: "strawberry",
    accent: "#E07A90",
    featured: true,
    variants: [{ name: "Seasonal Edition", sku: "SEA-LOVE", swatch: "#E07A90" }],
  },
];

const founders = [
  {
    slug: "supriya",
    name: "Supriya",
    bio: "One quarter of The Melt Society and one hundred percent chocolate-obsessed. Supriya helps turn our kitchen experiments into the little moments of melt we can't wait to share with you.",
    photoUrl: "/images/founders/supriya.jpg",
    sortOrder: 1,
  },
  {
    slug: "preeti",
    name: "Preeti",
    bio: "One of the four friends who decided that loving chocolate this much should be a full-time thing. Preeti brings the energy, the ideas and plenty of taste-testing enthusiasm.",
    photoUrl: "/images/founders/preeti.jpg",
    sortOrder: 2,
  },
  {
    slug: "anushree",
    name: "Anushree",
    bio: "Co-founder, co-dreamer and official member of the 'just one more piece' club. Anushree is all about making every Melt Society moment feel special.",
    photoUrl: "/images/founders/anushree.jpg",
    sortOrder: 3,
  },
  {
    slug: "joylin",
    name: "Joylin",
    bio: "The fourth corner of our chocolate square. Joylin is here to make sure every box, every bomb and every melt is something you'll want to share.",
    photoUrl: "/images/founders/joylin.jpg",
    sortOrder: 4,
  },
];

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
