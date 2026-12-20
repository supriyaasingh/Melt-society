"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import type { PublicFounder } from "./Founders";

const SHAPES = [
  "42% 58% 55% 45% / 48% 42% 58% 52%",
  "58% 42% 45% 55% / 52% 58% 42% 48%",
  "50% 50% 40% 60% / 60% 45% 55% 40%",
  "45% 55% 60% 40% / 45% 55% 45% 55%",
];

/** Playful founder card: blob-masked portrait (real photo), tilt-on-hover, handwritten fun fact. */
export function FounderCard({ founder, tint, index, compact }: { founder: PublicFounder; tint: string; index: number; compact?: boolean }) {
  const rotate = index % 2 === 0 ? -1.5 : 1.5;
  return (
    <motion.article
      whileHover={{ rotate: 0, y: -8 }}
      style={{ rotate }}
      transition={{ type: "spring", stiffness: 260, damping: 18 }}
      className="group relative h-full rounded-[28px] bg-cream p-5 text-cocoa shadow-[0_24px_50px_-24px_rgba(0,0,0,.7)]"
    >
      <div className="relative mx-auto aspect-square w-[78%]">
        <div className="absolute inset-0 scale-105 transition-transform duration-500 group-hover:scale-110" style={{ background: tint, borderRadius: SHAPES[index % 4] }} aria-hidden="true" />
        <div className="absolute inset-0 overflow-hidden" style={{ borderRadius: SHAPES[(index + 1) % 4] }}>
          {founder.photoUrl ? (
            <Image unoptimized={founder.photoUrl.startsWith("/media/")} src={founder.photoUrl} alt={`${founder.name}, co-founder of The Melt Society`} fill sizes="(min-width: 1024px) 220px, 60vw" className="object-cover" />
          ) : (
            <div className="grid h-full place-items-center bg-cocoa/10 font-display text-5xl">{founder.name[0]}</div>
          )}
        </div>
        <span className="absolute -right-2 top-2 rotate-12 text-2xl transition-transform group-hover:rotate-[24deg] group-hover:scale-125" aria-hidden="true">
          ♡
        </span>
      </div>
      <h3 className="mt-5 text-center font-hand text-4xl font-bold leading-none">{founder.name}</h3>
      <p className="mt-1 text-center text-xs font-semibold uppercase tracking-[0.2em] text-caramel-dark">{founder.roleTitle}</p>
      {!compact && <p className="mt-4 text-sm leading-relaxed text-cocoa/80">{founder.bio}</p>}
      {(founder.favourite || founder.funFact) && (
        <div className="mt-4 rounded-2xl bg-berry/20 p-3 font-hand text-lg leading-snug">
          {founder.favourite && <p>Favourite melt: {founder.favourite}</p>}
          {founder.funFact && !compact && <p>{founder.funFact}</p>}
        </div>
      )}
    </motion.article>
  );
}
