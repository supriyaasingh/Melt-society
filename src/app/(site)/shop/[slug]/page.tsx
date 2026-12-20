import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProductBySlug } from "@/lib/catalogue";
import { getSettings } from "@/lib/settings";
import { AddToCart } from "@/components/shop/AddToCart";
import { ProductVisual } from "@/components/ui/ProductVisual";
import { ReviewForm } from "@/components/shop/ReviewForm";
import { TrackProductView } from "@/components/providers/Analytics";
import { Reveal } from "@/components/ui/Reveal";
import { MeltSteps } from "@/components/home/MeltSteps";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  return p ? { title: p.name, description: p.shortDescription } : { title: "Not found" };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const [product, settings] = await Promise.all([getProductBySlug(slug), getSettings()]);
  if (!product) notFound();

  const isBomb = product.artVariant === "bomb" || product.artVariant === "coffee";
  const steps = product.preparationSteps?.split("\n").filter(Boolean) ?? [];
  const allergens = product.ingredients.filter((i) => i.isAllergen).map((i) => i.name);
  const avg = product.reviews.length ? product.reviews.reduce((s, r) => s + r.rating, 0) / product.reviews.length : null;

  return (
    <>
      <TrackProductView productId={product.id} />
      <div className="container-melt pt-6 text-sm text-cocoa/60">
        <nav aria-label="Breadcrumb">
          <Link href="/shop" className="hover:underline">Shop</Link> / <Link href={`/shop?category=${product.category.slug}`} className="hover:underline">{product.category.name}</Link> / <span className="text-cocoa">{product.name}</span>
        </nav>
      </div>
      <section className="container-melt grid gap-10 py-8 lg:grid-cols-2 lg:gap-16">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="relative aspect-square overflow-hidden rounded-[36px] p-10" style={{ background: `radial-gradient(circle at 50% 40%, ${product.accentColor}66, ${product.accentColor}12 70%)` }}>
            <ProductVisual image={product.image} artVariant={product.artVariant} accentColor={product.accentColor} name={product.name} priority />
          </div>
          {product.images.length > 1 && (
            <div className="mt-3 grid grid-cols-4 gap-3">
              {product.images.slice(1, 5).map((img) => (
                <div key={img.url} className="aspect-square overflow-hidden rounded-2xl bg-white">
                  <ProductVisual image={img} artVariant={product.artVariant} accentColor={product.accentColor} name={product.name} />
                </div>
              ))}
            </div>
          )}
        </div>
        <div>
          <p className="eyebrow text-caramel-dark">{product.category.name}</p>
          <h1 className="mt-2 text-4xl font-semibold leading-tight sm:text-5xl">{product.name}</h1>
          {avg != null && (
            <p className="mt-2 text-sm"><span className="text-caramel">{"★".repeat(Math.round(avg))}</span> {avg.toFixed(1)} · {product.reviews.length} review{product.reviews.length > 1 ? "s" : ""}</p>
          )}
          <p className="mt-4 text-lg text-cocoa/80">{product.shortDescription}</p>
          <div className="mt-8"><AddToCart product={product} ordersEnabled={settings.ordersEnabled} /></div>

          <div className="mt-10 divide-y divide-cocoa/10 rounded-3xl bg-white/60 px-6 ring-1 ring-cocoa/5">
            <Details title="Description" open><p className="whitespace-pre-line">{product.description}</p></Details>
            <Details title="Ingredients">
              {product.ingredients.length ? (
                <p>{product.ingredients.map((i) => i.name).join(", ")}.</p>
              ) : (
                <p className="text-cocoa/60">Full ingredient list will be published before launch.</p>
              )}
            </Details>
            <Details title="Allergen information">
              {product.allergenInfo || allergens.length ? (
                <>
                  {allergens.length > 0 && <p className="font-semibold">Contains: {allergens.join(", ")}.</p>}
                  {product.allergenInfo && <p className="mt-1 whitespace-pre-line">{product.allergenInfo}</p>}
                </>
              ) : (
                <p className="text-cocoa/60">Allergen details will be published before launch. If you have an allergy, please <Link className="underline" href="/contact">contact us</Link> before ordering.</p>
              )}
            </Details>
            {steps.length > 0 && (
              <Details title={isBomb ? "How to melt it" : "Preparation"}>
                <ol className="list-decimal space-y-1 pl-5">{steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
              </Details>
            )}
            {product.servingInstructions && <Details title="Serving & storage"><p className="whitespace-pre-line">{product.servingInstructions}</p></Details>}
            {(product.netWeight || product.shelfLife) && (
              <Details title="Good to know">
                {product.netWeight && <p>Net weight: {product.netWeight}</p>}
                {product.shelfLife && <p>Shelf life: {product.shelfLife}</p>}
              </Details>
            )}
          </div>
        </div>
      </section>

      {isBomb && <MeltSteps />}

      <section className="container-melt py-16" aria-labelledby="reviews-title">
        <h2 id="reviews-title" className="text-3xl font-semibold">What the society says</h2>
        <div className="mt-8 grid gap-10 lg:grid-cols-2">
          <div className="space-y-4">
            {product.reviews.length === 0 ? (
              <p className="text-cocoa/60">No reviews yet — once our first chocolates are out in the world, reviews will appear here.</p>
            ) : (
              product.reviews.map((r, i) => (
                <Reveal key={r.id} delay={i * 0.05} className="card p-5">
                  <p className="text-caramel" aria-label={`${r.rating} out of 5`}>{"★".repeat(r.rating)}<span className="text-cocoa/15">{"★".repeat(5 - r.rating)}</span></p>
                  {r.title && <p className="mt-1 font-semibold">{r.title}</p>}
                  <p className="mt-1 text-cocoa/80">{r.body}</p>
                  <p className="mt-2 text-xs text-cocoa/50">— {r.authorName}</p>
                </Reveal>
              ))
            )}
          </div>
          <div className="card p-6">
            <h3 className="text-xl font-semibold">Tried it? Tell us everything.</h3>
            <div className="mt-4"><ReviewForm productId={product.id} /></div>
          </div>
        </div>
      </section>
    </>
  );
}

function Details({ title, children, open }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details className="group py-4" open={open}>
      <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">
        {title}
        <span className="text-xl transition group-open:rotate-45" aria-hidden="true">+</span>
      </summary>
      <div className="mt-3 text-sm leading-relaxed text-cocoa/80">{children}</div>
    </details>
  );
}
