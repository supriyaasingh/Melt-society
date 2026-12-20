import type { Metadata } from "next";
import Link from "next/link";
import { getCategories, getProducts } from "@/lib/catalogue";
import { getSettings } from "@/lib/settings";
import { ProductCard } from "@/components/shop/ProductCard";
import { Particles } from "@/components/ui/Particles";

export const metadata: Metadata = { title: "Shop chocolates", description: "Hot chocolate bombs, coffee bombs, dark chocolate creations and special editions." };

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function ShopPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const category = one(sp.category)?.slice(0, 80);
  const q = one(sp.q)?.slice(0, 80);
  const sort = one(sp.sort);
  const available = one(sp.available) === "1";
  const [categories, products, settings] = await Promise.all([getCategories(), getProducts({ category, q, sort, available }), getSettings()]);
  const active = categories.find((c) => c.slug === category);

  const href = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { category, q, sort, available: available ? "1" : undefined, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/shop?${s}` : "/shop";
  };

  return (
    <>
      <section className="relative overflow-hidden bg-cocoa py-16 text-cream sm:py-20">
        <div className="grain absolute inset-0 opacity-50" aria-hidden="true" />
        <Particles tone="dark" />
        <div className="container-melt relative">
          <p className="eyebrow text-berry">The collection</p>
          <h1 className="mt-3 text-5xl font-semibold sm:text-6xl">{active ? active.name : <>All the good <span className="font-hand text-berry">stuff.</span></>}</h1>
          <p className="mt-4 max-w-xl text-cream/75">{active?.description || active?.tagline || "Bombs that burst, bars that snap and boxes made for gifting. Pick your melt."}</p>
          {!settings.ordersEnabled && (
            <p className="mt-6 inline-flex rounded-full bg-berry/20 px-4 py-2 text-sm text-berry-light">
              ✦ We launch in {settings.launchDateLabel || "2027"}. Browse now & <Link href="/preorder" className="ml-1 font-semibold underline">register interest</Link>.
            </p>
          )}
        </div>
      </section>

      <div className="container-melt py-10">
        <form action="/shop" className="flex flex-col gap-3 sm:flex-row sm:items-center" role="search">
          {category && <input type="hidden" name="category" value={category} />}
          <label htmlFor="shop-q" className="sr-only">Search products</label>
          <input id="shop-q" name="q" defaultValue={q} maxLength={80} placeholder="Search flavours, bombs, dark…" className="input !rounded-full sm:max-w-sm" />
          <label htmlFor="shop-sort" className="sr-only">Sort</label>
          <select id="shop-sort" name="sort" defaultValue={sort ?? ""} className="input !rounded-full sm:max-w-[200px]">
            <option value="">Featured</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="name">Name A–Z</option>
          </select>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" name="available" value="1" defaultChecked={available} className="h-4 w-4 accent-cocoa" /> In stock only
          </label>
          <button className="btn-cocoa">Apply</button>
        </form>

        <nav aria-label="Categories" className="no-scrollbar -mx-5 mt-6 flex gap-2 overflow-x-auto px-5 pb-2">
          <Link href={href({ category: undefined })} className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${!category ? "bg-cocoa text-cream" : "bg-white/70 hover:bg-berry/30"}`}>All</Link>
          {categories.map((c) => (
            <Link key={c.slug} href={href({ category: c.slug })} className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition ${category === c.slug ? "bg-cocoa text-cream" : "bg-white/70 hover:bg-berry/30"}`}>
              {c.name}
            </Link>
          ))}
        </nav>

        {q && <p className="mt-6 text-sm text-cocoa/70">{products.length} result{products.length === 1 ? "" : "s"} for “{q}”</p>}

        {products.length === 0 ? (
          <div className="mt-16 text-center">
            <p className="font-display text-3xl">No chocolates match that (yet).</p>
            <Link href="/shop" className="btn-ghost mt-6">Clear filters</Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p, i) => <ProductCard key={p.id} product={p} ordersEnabled={settings.ordersEnabled} index={i} />)}
          </div>
        )}
      </div>
    </>
  );
}
