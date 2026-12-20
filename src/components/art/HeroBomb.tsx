"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useState } from "react";

/**
 * Animated hero: a hot chocolate bomb sitting in a mug. It wobbles, cracks,
 * splits open, marshmallows pop out and chocolate drips down the mug.
 * Pure SVG + transforms/opacity (GPU friendly). Tap to replay.
 * Honours prefers-reduced-motion (shows the opened state, no motion).
 */
const CRACK = "M250 92 L238 128 L258 160 L240 196 L262 232 L245 268 L258 302 L250 336";
const LEFT = `M250 92 A122 122 0 0 0 250 336 L258 302 L245 268 L262 232 L240 196 L258 160 L238 128 Z`;
const RIGHT = `M250 92 A122 122 0 0 1 250 336 L258 302 L245 268 L262 232 L240 196 L258 160 L238 128 Z`;

const SPECKLES = Array.from({ length: 46 }, (_, i) => {
  const a = (i * 137.5 * Math.PI) / 180;
  const r = 20 + ((i * 53) % 120);
  return { x: 250 + Math.cos(a) * r * 1.05, y: 420 + Math.sin(a) * r * 0.62, s: 1.2 + ((i * 7) % 3) };
});

const DRIPS = [
  { x: 132, h: 70, d: 0 },
  { x: 170, h: 120, d: 0.15 },
  { x: 214, h: 90, d: 0.3 },
  { x: 282, h: 140, d: 0.1 },
  { x: 330, h: 80, d: 0.25 },
  { x: 362, h: 54, d: 0.4 },
];

export function HeroBomb({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  const [run, setRun] = useState(0);
  const t = (delay: number, duration = 0.7) => (reduce ? { duration: 0 } : { delay, duration, ease: [0.22, 1, 0.36, 1] as const });

  return (
    <button
      type="button"
      onClick={() => setRun((r) => r + 1)}
      className={`group relative block cursor-pointer select-none ${className ?? ""}`}
      aria-label="Replay the chocolate bomb melting animation"
    >
      <svg key={run} viewBox="0 0 500 600" className="h-full w-full overflow-visible" aria-hidden="true">
        <defs>
          <radialGradient id="hb-sphere" cx="250" cy="214" r="160" fx="200" fy="150" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#a4664a" />
            <stop offset="50%" stopColor="#5a3022" />
            <stop offset="100%" stopColor="#1d0f0c" />
          </radialGradient>
          <linearGradient id="hb-mug" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#d9cdbf" />
            <stop offset="35%" stopColor="#f6efe6" />
            <stop offset="70%" stopColor="#ece2d5" />
            <stop offset="100%" stopColor="#bfb1a1" />
          </linearGradient>
          <linearGradient id="hb-drip" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4a2619" />
            <stop offset="100%" stopColor="#2a1512" />
          </linearGradient>
          <clipPath id="hb-left">
            <path d={LEFT} />
          </clipPath>
          <clipPath id="hb-right">
            <path d={RIGHT} />
          </clipPath>
          <filter id="hb-blur">
            <feGaussianBlur stdDeviation="10" />
          </filter>
        </defs>

        {/* steam */}
        {!reduce &&
          [200, 250, 300].map((x, i) => (
            <path
              key={x}
              d={`M${x} 70c-18-24 18-36 0-62`}
              stroke="#fff3e5"
              strokeOpacity=".5"
              strokeWidth="14"
              strokeLinecap="round"
              fill="none"
              opacity="0"
              filter="url(#hb-blur)"
              className="animate-steam"
              style={{ animationDelay: `${i * 0.9 + 2.6}s`, transformBox: "fill-box" }}
            />
          ))}

        {/* table shadow */}
        <ellipse cx="250" cy="572" rx="190" ry="20" fill="#120a08" opacity=".45" filter="url(#hb-blur)" />

        {/* mug */}
        <path d="M384 360c58-8 86 34 74 86-12 50-58 70-92 62" stroke="#e8ddcf" strokeWidth="26" fill="none" strokeLinecap="round" />
        <path d="M384 360c58-8 86 34 74 86-12 50-58 70-92 62" stroke="#c9bba9" strokeWidth="8" fill="none" strokeLinecap="round" opacity=".5" />
        <path d="M110 316h280l-14 210c-2 30-26 48-56 48H180c-30 0-54-18-56-48z" fill="url(#hb-mug)" />
        {SPECKLES.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.s} fill="#6b5546" opacity=".45" />
        ))}
        <ellipse cx="250" cy="316" rx="140" ry="28" fill="#efe6da" />
        <ellipse cx="250" cy="318" rx="124" ry="20" fill="#3b1d15" />

        {/* chocolate drips over the rim */}
        {DRIPS.map((d) => (
          <motion.path
            key={d.x}
            d={`M${d.x - 16} 316 h32 v${d.h - 16} a16 16 0 0 1 -32 0z`}
            fill="url(#hb-drip)"
            initial={reduce ? false : { scaleY: 0, opacity: 0 }}
            animate={{ scaleY: 1, opacity: 1 }}
            transition={t(2.5 + d.d, 1.6)}
            style={{ transformOrigin: `${d.x}px 316px` }}
          />
        ))}
        <motion.path
          d="M112 318c40 18 236 18 276 0l-2 14c-30 16-242 16-272 0z"
          fill="#3b1d15"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={t(2.4, 0.6)}
        />

        {/* marshmallows bursting out */}
        {[
          { x: 214, y: 214, r: -14, d: 0 },
          { x: 258, y: 190, r: 12, d: 0.12 },
          { x: 236, y: 250, r: 30, d: 0.22 },
          { x: 276, y: 236, r: -24, d: 0.3 },
        ].map((m, i) => (
          <motion.g
            key={i}
            initial={reduce ? false : { y: 40, scale: 0.4, opacity: 0 }}
            animate={{ y: [40, -26, -14], scale: 1, opacity: 1 }}
            transition={reduce ? { duration: 0 } : { delay: 2.15 + m.d, duration: 1.1, ease: "easeOut" }}
          >
            <rect x={m.x - 18} y={m.y - 15} width="36" height="30" rx="9" fill="#fffaf2" transform={`rotate(${m.r} ${m.x} ${m.y})`} />
            <rect x={m.x - 18} y={m.y - 15} width="36" height="10" rx="6" fill="#f3e4d6" transform={`rotate(${m.r} ${m.x} ${m.y})`} />
          </motion.g>
        ))}
        <motion.ellipse
          cx="250"
          cy="300"
          rx="70"
          ry="14"
          fill="#5a3022"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={t(2.1, 0.4)}
        />

        {/* the bomb: wobble → crack → split */}
        <motion.g
          initial={reduce ? false : { y: -120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 120, damping: 12, delay: 0.2 }}
        >
          <motion.g
            animate={reduce ? undefined : { rotate: [0, -3, 3, -2, 2, 0] }}
            transition={{ delay: 0.9, duration: 0.7 }}
            style={{ transformOrigin: "250px 336px" }}
          >
            {(["left", "right"] as const).map((side) => (
              <motion.g
                key={side}
                initial={reduce ? false : { x: 0, rotate: 0 }}
                animate={{ x: side === "left" ? -34 : 34, rotate: side === "left" ? -14 : 14 }}
                transition={reduce ? { duration: 0 } : { delay: 1.95, type: "spring", stiffness: 140, damping: 11 }}
                style={{ transformOrigin: "250px 330px" }}
              >
                <path d={side === "left" ? LEFT : RIGHT} fill="url(#hb-sphere)" />
                <g clipPath={`url(#hb-${side})`}>
                  <path
                    d="M120 150c22-30 40 24 66-8s38 26 64-6 40 24 64-6 36 20 70 8"
                    stroke="#F6A6B5"
                    strokeWidth="10"
                    fill="none"
                    strokeLinecap="round"
                  />
                  <path d="M128 190c26-22 40 20 66-4s34 18 60-6 36 16 66-2" stroke="#C98245" strokeWidth="6" fill="none" strokeLinecap="round" />
                  {[
                    [170, 120, 30],
                    [214, 104, -20],
                    [292, 118, 50],
                    [318, 150, -40],
                    [190, 140, 70],
                  ].map(([x, y, r], i) => (
                    <rect key={i} x={x} y={y} width="16" height="6" rx="3" fill={i % 2 ? "#fff3e5" : "#F6A6B5"} transform={`rotate(${r} ${x} ${y})`} />
                  ))}
                  <ellipse cx="188" cy="150" rx="40" ry="16" fill="#fff" opacity=".16" transform="rotate(-35 188 150)" />
                </g>
                {/* chocolate shell thickness on the broken edge */}
                <path d={CRACK} stroke="#2a1512" strokeWidth="7" fill="none" strokeLinejoin="round" />
              </motion.g>
            ))}
            <motion.path
              d={CRACK}
              stroke="#fff3e5"
              strokeWidth="3"
              fill="none"
              strokeLinejoin="round"
              initial={reduce ? false : { pathLength: 0, opacity: 1 }}
              animate={{ pathLength: 1, opacity: 0 }}
              transition={reduce ? { duration: 0 } : { pathLength: { delay: 1.4, duration: 0.5 }, opacity: { delay: 1.95, duration: 0.2 } }}
            />
          </motion.g>
        </motion.g>
      </svg>
      <span className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-cream/10 px-3 py-1 font-hand text-lg text-cream/80 opacity-0 backdrop-blur transition group-hover:opacity-100 group-focus-visible:opacity-100">
        tap to melt again ♡
      </span>
    </button>
  );
}
