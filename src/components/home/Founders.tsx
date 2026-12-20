import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/ui/Reveal";
import { FounderCard } from "./FounderCard";

export type PublicFounder = {
  slug: string;
  name: string;
  roleTitle: string;
  bio: string;
  funFact: string | null;
  favourite: string | null;
  photoUrl: string | null;
};

/** Where each founder stands in the real group photo (for the name tags). */
const TAG_POS: Record<string, { left: string; top: string; rot: number }> = {
  preeti: { left: "28%", top: "74%", rot: -6 },
  anushree: { left: "48%", top: "56%", rot: 4 },
  supriya: { left: "67%", top: "64%", rot: -3 },
  joylin: { left: "87%", top: "80%", rot: 6 },
};

const TINTS = ["#F6A6B5", "#C98245", "#E0A46E", "#FBD0D8"];

export function FoundersSection({ founders, compact = false }: { founders: PublicFounder[]; compact?: boolean }) {
  return (
    <section className="relative overflow-hidden bg-cocoa py-20 text-cream sm:py-28" aria-labelledby="founders-title">
      <div className="grain absolute inset-0 opacity-50" aria-hidden="true" />
      <div className="container-melt relative">
        <div className="grid items-center gap-12 lg:grid-cols-[0.9fr_1.1fr]">
          <Reveal>
            <p className="eyebrow text-berry">Meet the Society</p>
            <h2 id="founders-title" className="mt-4 text-4xl font-semibold leading-[1.02] sm:text-6xl">
              Four Friends.
              <br />
              One Chocolate <span className="font-hand text-[1.15em] font-bold text-berry">Obsession.</span>
            </h2>
            <p className="mt-6 max-w-md text-lg text-cream/80">
              From chocolate experiments to building our own little chocolate universe. Meet the four friends behind The Melt Society.
            </p>
            {compact && (
              <Link href="/about" className="btn-ghost-light mt-8">
                Know our story <span aria-hidden="true">→</span>
              </Link>
            )}
          </Reveal>

          <Reveal delay={0.1} className="relative">
            <figure className="relative mx-auto max-w-2xl rotate-[1.5deg] bg-[#fbf3e8] p-3 pb-14 shadow-[0_30px_60px_-20px_rgba(0,0,0,.6)] transition-transform duration-500 hover:rotate-0 sm:p-4 sm:pb-16">
              <span className="absolute -top-4 left-8 h-8 w-24 -rotate-6 bg-berry/70" aria-hidden="true" />
              <span className="absolute -top-4 right-10 h-8 w-20 rotate-6 bg-caramel/60" aria-hidden="true" />
              <div className="relative aspect-[4/3] overflow-hidden">
                <Image
                  src="/images/founders/society-group.jpg"
                  alt="The four founders of The Melt Society — Preeti, Anushree, Supriya and Joylin — smiling together outdoors"
                  fill
                  sizes="(min-width: 1024px) 640px, 100vw"
                  className="object-cover"
                />
                {founders.map((f) => {
                  const p = TAG_POS[f.slug];
                  if (!p) return null;
                  return (
                    <span
                      key={f.slug}
                      className="absolute -translate-x-1/2 rounded-md bg-cream/95 px-2.5 py-0.5 font-hand text-lg font-bold text-cocoa shadow-md sm:text-2xl"
                      style={{ left: p.left, top: p.top, transform: `translateX(-50%) rotate(${p.rot}deg)` }}
                    >
                      {f.name}
                    </span>
                  );
                })}
              </div>
              <figcaption className="absolute bottom-3 left-0 right-0 text-center font-hand text-2xl text-cocoa sm:bottom-4 sm:text-3xl">
                the whole melty gang ♡
              </figcaption>
            </figure>
          </Reveal>
        </div>

        <ul className="mt-20 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {founders.map((f, i) => (
            <Reveal as="li" key={f.slug} delay={i * 0.08}>
              <FounderCard founder={f} tint={TINTS[i % TINTS.length]} index={i} compact={compact} />
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
