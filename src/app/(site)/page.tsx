import { Hero } from "@/components/home/Hero";
import { Marquee } from "@/components/home/Marquee";
import { CategoryWorld } from "@/components/home/CategoryWorld";
import { MeltSteps } from "@/components/home/MeltSteps";
import { FoundersSection } from "@/components/home/Founders";
import { PreorderBand } from "@/components/home/PreorderBand";
import { ProductCard } from "@/components/shop/ProductCard";
import { Reveal } from "@/components/ui/Reveal";
import { getCategories, getFeaturedProducts, getPublicFounders } from "@/lib/catalogue";
import { getSettings } from "@/lib/settings";
import Link from "next/link";

export default async function HomePage() {
  const [categories, featured, founders, settings] = await Promise.all([
    getCategories(),
    getFeaturedProducts(),
    getPublicFounders(),
    getSettings(),
  ]);

  return (
    <>
      <Hero />
      <CategoryWorld categories={categories} />
      <Marquee />
      <MeltSteps />

      {featured.length > 0 && (
        <section className="container-melt py-20 sm:py-24" aria-labelledby="featured-title">
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow text-caramel-dark">The line-up</p>
              <h2 id="featured-title" className="mt-2 text-4xl font-semibold sm:text-5xl">
                Pick your <span className="font-hand text-[1.15em] text-berry-dark">melt.</span>
              </h2>
            </div>
            <Link href="/shop" className="btn-ghost">
              Shop everything →
            </Link>
          </Reveal>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((p, i) => (
              <ProductCard key={p.id} product={p} ordersEnabled={settings.ordersEnabled} index={i} />
            ))}
          </div>
        </section>
      )}

      <FoundersSection founders={founders} compact />
      <PreorderBand open={settings.preordersOpen} launch={settings.launchDateLabel} />
    </>
  );
}
