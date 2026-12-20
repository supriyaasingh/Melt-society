import type { Metadata } from "next";
import Link from "next/link";
import { getPublicFounders } from "@/lib/catalogue";
import { FoundersSection } from "@/components/home/Founders";
import { Reveal } from "@/components/ui/Reveal";
import { ChocoArt } from "@/components/art/ChocoArt";
import { Particles } from "@/components/ui/Particles";

export const metadata: Metadata = { title: "Our story — Meet the Society", description: "Four friends. One chocolate obsession. A whole lot of melting." };

const CHAPTERS = [
  { tag: "Chapter 1", title: "It started with a mug.", body: "Four friends, one table, and a shared belief that a good cup of hot chocolate can fix almost anything.", art: "bomb" },
  { tag: "Chapter 2", title: "Then came the experiments.", body: "Shells that cracked too soon, drizzles that went everywhere, and a lot of very happy taste-testers. Every melt got a little better.", art: "bar" },
  { tag: "Chapter 3", title: "The Society was born.", body: "We wanted chocolate that feels like a moment — something you drop, pour, watch, share and post. So we gave it a name.", art: "gift" },
  { tag: "Chapter 4", title: "2027: the first melt.", body: "We're getting ready to launch. Join the waitlist and be part of the Society from day one.", art: "strawberry" },
];

export default async function AboutPage() {
  const founders = await getPublicFounders();
  return (
    <>
      <section className="relative overflow-hidden bg-cream-200 py-20 sm:py-28">
        <Particles />
        <div className="container-melt relative max-w-4xl text-center">
          <p className="eyebrow text-caramel-dark">Our story</p>
          <h1 className="mt-4 text-5xl font-semibold leading-[1.02] sm:text-7xl text-balance">
            Four friends. One chocolate obsession. <span className="font-hand text-berry-dark">A whole lot of melting.</span>
          </h1>
        </div>
      </section>

      <section className="container-melt max-w-5xl py-20">
        <ol className="relative space-y-16 before:absolute before:left-6 before:top-0 before:h-full before:w-1 before:rounded-full before:bg-gradient-to-b before:from-berry before:via-caramel before:to-cocoa sm:before:left-1/2">
          {CHAPTERS.map((c, i) => (
            <Reveal as="li" key={c.tag} className={`relative grid items-center gap-6 pl-16 sm:grid-cols-2 sm:pl-0 ${i % 2 ? "sm:[&>*:first-child]:order-2" : ""}`}>
              <div className={`${i % 2 ? "sm:pl-14" : "sm:pr-14 sm:text-right"}`}>
                <p className="font-hand text-2xl text-berry-dark">{c.tag}</p>
                <h2 className="mt-1 text-3xl font-semibold">{c.title}</h2>
                <p className="mt-2 text-cocoa/75">{c.body}</p>
              </div>
              <div className={`${i % 2 ? "sm:pr-14" : "sm:pl-14"}`}>
                <ChocoArt variant={c.art} className="mx-auto w-40 sm:w-52" />
              </div>
              <span className="absolute left-[14px] top-3 h-5 w-5 rounded-full border-4 border-cream bg-cocoa sm:left-1/2 sm:-translate-x-1/2" aria-hidden="true" />
            </Reveal>
          ))}
        </ol>
      </section>

      <FoundersSection founders={founders} />

      <section className="container-melt py-20 text-center">
        <h2 className="text-4xl font-semibold">Want to melt with us?</h2>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/preorder" className="btn-pink">Join the waitlist</Link>
          <Link href="/contact" className="btn-ghost">Say hello</Link>
        </div>
      </section>
    </>
  );
}
