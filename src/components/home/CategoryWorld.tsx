import Link from "next/link";
import { ChocoArt } from "@/components/art/ChocoArt";
import { Reveal } from "@/components/ui/Reveal";

const TINT: Record<string, string> = { bomb: "#F6A6B5", coffee: "#C98245", bar: "#E0A46E", gift: "#F6A6B5", strawberry: "#FBD0D8" };

export function CategoryWorld({ categories }: { categories: { slug: string; name: string; tagline: string | null; artVariant: string }[] }) {
  return (
    <section className="container-melt py-20 sm:py-24" aria-labelledby="world-title">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Reveal>
          <h2 id="world-title" className="text-4xl font-semibold sm:text-5xl">
            Our Chocolate World <span className="text-berry-dark">♡</span>
          </h2>
          <svg width="160" height="14" viewBox="0 0 160 14" className="mt-1" aria-hidden="true">
            <path d="M2 10c30-8 60-8 90-2s46 2 66-4" stroke="#E07A90" strokeWidth="3" fill="none" strokeLinecap="round" />
          </svg>
        </Reveal>
        <Link href="/shop" className="text-sm font-semibold underline-offset-4 hover:underline">
          Explore all products →
        </Link>
      </div>
      <ul className="no-scrollbar -mx-5 mt-10 flex snap-x gap-5 overflow-x-auto px-5 pb-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-5">
        {categories.map((c, i) => (
          <Reveal as="li" key={c.slug} delay={i * 0.07} className="w-[64%] shrink-0 snap-center sm:w-auto">
            <Link href={`/shop?category=${c.slug}`} className="group block text-center">
              <div className="relative mx-auto aspect-square w-full max-w-[220px]">
                <div
                  className="absolute inset-2 rounded-blob opacity-60 transition-all duration-500 group-hover:rotate-12 group-hover:scale-110 group-hover:opacity-90"
                  style={{ background: TINT[c.artVariant] ?? "#F6A6B5" }}
                  aria-hidden="true"
                />
                <ChocoArt variant={c.artVariant} accent="#F6A6B5" className="relative transition-transform duration-500 group-hover:-translate-y-2 group-hover:scale-105" title={c.name} />
              </div>
              <h3 className="mt-3 font-display text-xl font-semibold leading-tight">{c.name}</h3>
              {c.tagline && <p className="mt-1 text-sm text-cocoa/65">{c.tagline}</p>}
            </Link>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
