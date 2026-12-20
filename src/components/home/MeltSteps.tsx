"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";

const STEPS = [
  { n: "01", title: "Drop it.", body: "Place one bomb in your favourite (big) mug.", hand: "plop!" },
  { n: "02", title: "Pour hot milk.", body: "Slowly pour steaming hot milk over the top. Slowly — this is the good part.", hand: "pssshhh…" },
  { n: "03", title: "Watch the magic.", body: "The shell melts, the surprise bursts out. Stir, sip, repeat.", hand: "✨ ta-da ✨" },
];

/** Scroll-triggered storytelling: a milk level rises and the bomb melts as you scroll through the steps. */
export function MeltSteps() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 40%"] });
  const milk = useTransform(scrollYProgress, [0.2, 0.75], reduce ? [1, 1] : [0, 1]);
  const melt = useTransform(scrollYProgress, [0.45, 0.95], reduce ? [1, 1] : [0, 1]);
  const bombY = useTransform(scrollYProgress, [0, 0.35], reduce ? [0, 0] : [-50, 0]);
  const bombScale = useTransform(melt, [0, 1], [1, 0.25]);
  const bombOpacity = useTransform(melt, [0, 1], [1, 0]);
  const liquid = useTransform(melt, [0, 1], ["#d9c2a7", "#6b3a28"]);
  const milkY = useTransform(milk, [0, 1], [310, 130]);

  return (
    <section ref={ref} className="relative overflow-hidden bg-cream-200 py-20 sm:py-28" aria-labelledby="how-title">
      <div className="container-melt grid items-center gap-12 lg:grid-cols-2">
        <div className="relative mx-auto w-full max-w-sm" aria-hidden="true">
          <svg viewBox="0 -40 300 360" className="w-full overflow-visible">
            <defs>
              <clipPath id="ms-cup">
                <path d="M50 110h200l-14 160c-2 22-18 34-40 34h-92c-22 0-38-12-40-34z" />
              </clipPath>
            </defs>
            <path d="M246 140c40-4 56 26 46 56-8 26-36 36-58 30" stroke="#75432E" strokeWidth="16" fill="none" strokeLinecap="round" />
            <path d="M50 110h200l-14 160c-2 22-18 34-40 34h-92c-22 0-38-12-40-34z" fill="#fffaf3" stroke="#75432E" strokeWidth="5" />
            <g clipPath="url(#ms-cup)">
              <motion.rect x="40" width="220" height="220" style={{ y: milkY, fill: liquid }} />
            </g>
            <motion.g style={{ y: bombY, scale: bombScale, opacity: bombOpacity, transformOrigin: "150px 120px" }}>
              <circle cx="150" cy="90" r="52" fill="#5a3022" />
              <path d="M104 80c14-16 22 12 38-4s20 12 36-4 18 10 26 6" stroke="#F6A6B5" strokeWidth="6" fill="none" strokeLinecap="round" />
              <ellipse cx="132" cy="70" rx="16" ry="7" fill="#fff" opacity=".2" transform="rotate(-30 132 70)" />
            </motion.g>
            <path d="M50 110h200" stroke="#75432E" strokeWidth="5" strokeLinecap="round" />
          </svg>
        </div>
        <div>
          <p className="eyebrow text-caramel-dark">How it melts</p>
          <h2 id="how-title" className="mt-3 text-4xl font-semibold sm:text-5xl">Three steps to pure joy.</h2>
          <ol className="mt-10 space-y-8">
            {STEPS.map((s, i) => (
              <motion.li
                key={s.n}
                initial={reduce ? false : { opacity: 0, x: 40 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ delay: i * 0.15, duration: 0.6 }}
                className="flex gap-5"
              >
                <span className="font-display text-5xl font-semibold text-berry-dark">{s.n}</span>
                <div>
                  <h3 className="text-2xl font-semibold">
                    {s.title} <span className="ml-1 font-hand text-xl font-normal text-caramel-dark">{s.hand}</span>
                  </h3>
                  <p className="mt-1 text-cocoa/75">{s.body}</p>
                </div>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
