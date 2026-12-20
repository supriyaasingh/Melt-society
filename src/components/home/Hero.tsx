"use client";

import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { HeroBomb } from "@/components/art/HeroBomb";
import { Particles } from "@/components/ui/Particles";
import { DripEdge } from "@/components/ui/Drip";

const line = {
  hidden: { opacity: 0, y: 40 },
  show: (i: number) => ({ opacity: 1, y: 0, transition: { delay: 0.15 + i * 0.12, duration: 0.8, ease: [0.22, 1, 0.36, 1] as const } }),
};

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const yArt = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 120]);
  const yText = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 60]);
  const glow = useTransform(scrollYProgress, [0, 1], [1, 0.4]);

  return (
    <section ref={ref} className="relative overflow-hidden bg-cocoa text-cream">
      <div className="grain absolute inset-0 opacity-60" aria-hidden="true" />
      <motion.div
        aria-hidden="true"
        style={{ opacity: glow }}
        className="absolute -right-40 top-10 h-[620px] w-[620px] rounded-full bg-[radial-gradient(circle,rgba(201,130,69,.45),transparent_65%)]"
      />
      <div aria-hidden="true" className="absolute -left-40 bottom-0 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(246,166,181,.18),transparent_65%)]" />
      <Particles tone="dark" />

      <div className="container-melt relative grid items-center gap-6 pb-32 pt-12 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-4 lg:pb-40 lg:pt-20">
        <motion.div style={{ y: yText }} className="relative z-10 text-center lg:text-left">
          <motion.p variants={line} initial="hidden" animate="show" custom={0} className="eyebrow text-cream/70">
            The Melt Society
          </motion.p>
          <h1 className="mt-5 text-[2.9rem] font-semibold leading-[0.98] sm:text-6xl xl:text-[5.2rem]">
            <motion.span variants={line} initial="hidden" animate="show" custom={1} className="block">
              Warning:
            </motion.span>
            <motion.span variants={line} initial="hidden" animate="show" custom={2} className="block">
              May Cause
            </motion.span>
            <motion.span variants={line} initial="hidden" animate="show" custom={3} className="block">
              Serious{" "}
              <span className="relative inline-block font-hand text-[1.18em] font-bold text-berry">
                Cravings.
                <svg className="absolute -right-8 -top-2 h-8 w-8 sm:-right-10 sm:h-10 sm:w-10" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11z" fill="none" stroke="#F6A6B5" strokeWidth="1.6" />
                </svg>
              </span>
            </motion.span>
          </h1>
          <motion.p variants={line} initial="hidden" animate="show" custom={4} className="mx-auto mt-6 max-w-md text-lg text-cream/80 lg:mx-0">
            Your next chocolate obsession starts here.
          </motion.p>
          <motion.div variants={line} initial="hidden" animate="show" custom={5} className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
            <Link href="/shop" className="btn-pink !px-7 !py-4 uppercase">
              Explore the good stuff <span aria-hidden="true">→</span>
            </Link>
            <Link href="/about" className="btn-ghost-light !px-7 !py-4 uppercase">
              Our story
            </Link>
          </motion.div>
        </motion.div>

        <motion.div style={{ y: yArt }} className="relative mx-auto w-full max-w-[520px]">
          <motion.p
            initial={{ opacity: 0, rotate: -12 }}
            animate={{ opacity: 1, rotate: -8 }}
            transition={{ delay: 1.2 }}
            className="absolute -left-2 top-4 z-10 hidden font-hand text-2xl leading-tight text-cream/90 sm:block lg:-left-20"
          >
            Hot Chocolate
            <br />
            Bombs ♡
            <svg width="70" height="40" viewBox="0 0 70 40" className="ml-10 mt-1" aria-hidden="true">
              <path d="M2 4c10 22 30 30 60 26m0 0-8-7m8 7-9 5" stroke="#FFF3E5" strokeWidth="2" fill="none" strokeLinecap="round" />
            </svg>
          </motion.p>
          <HeroBomb className="aspect-[5/6] w-full" />
          <motion.div
            initial={{ opacity: 0, y: 20, rotate: 8 }}
            animate={{ opacity: 1, y: 0, rotate: 5 }}
            transition={{ delay: 3.2, type: "spring" }}
            className="absolute -right-2 top-[30%] w-40 bg-[#f4e6d0] p-4 font-hand text-xl leading-snug text-cocoa shadow-melt sm:-right-6 sm:w-44"
          >
            <span className="absolute -top-3 left-1/2 h-6 w-16 -translate-x-1/2 rotate-[-4deg] bg-berry/60" aria-hidden="true" />
            Drop it.
            <br />
            Pour hot milk.
            <br />
            Watch the magic. ♡
          </motion.div>
        </motion.div>
      </div>
      <DripEdge color="#FFF3E5" flip className="absolute -bottom-px left-0" />
    </section>
  );
}
