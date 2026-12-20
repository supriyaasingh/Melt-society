/** Floating chocolate shards, hearts & sprinkles. CSS-only animation (cheap on mobile). */
const BITS = [
  { x: 6, y: 18, s: 14, d: 0, k: "shard" },
  { x: 14, y: 72, s: 10, d: 1.4, k: "heart" },
  { x: 28, y: 8, s: 8, d: 2.2, k: "dot" },
  { x: 44, y: 86, s: 12, d: 0.6, k: "shard" },
  { x: 58, y: 12, s: 9, d: 3.1, k: "sprinkle" },
  { x: 72, y: 64, s: 14, d: 1.9, k: "heart" },
  { x: 86, y: 24, s: 11, d: 0.9, k: "shard" },
  { x: 92, y: 80, s: 8, d: 2.7, k: "sprinkle" },
  { x: 36, y: 46, s: 7, d: 4.1, k: "dot" },
  { x: 66, y: 38, s: 8, d: 3.6, k: "sprinkle" },
];

export function Particles({ className = "", tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  const choc = tone === "light" ? "#75432E" : "#C98245";
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {BITS.map((b, i) => (
        <span
          key={i}
          className="absolute animate-floaty"
          style={{ left: `${b.x}%`, top: `${b.y}%`, animationDelay: `${b.d}s`, animationDuration: `${6 + (i % 4)}s` }}
        >
          <svg width={b.s * 2} height={b.s * 2} viewBox="0 0 20 20">
            {b.k === "shard" && <path d="M3 6l9-4 5 8-7 8-6-4z" fill={choc} opacity=".55" />}
            {b.k === "heart" && <path d="M10 17s-7-4.5-7-9a4 4 0 0 1 7-2.5A4 4 0 0 1 17 8c0 4.5-7 9-7 9z" fill="#F6A6B5" opacity=".7" />}
            {b.k === "dot" && <circle cx="10" cy="10" r="5" fill="#C98245" opacity=".5" />}
            {b.k === "sprinkle" && <rect x="3" y="8" width="14" height="4" rx="2" fill="#F6A6B5" opacity=".75" transform="rotate(35 10 10)" />}
          </svg>
        </span>
      ))}
    </div>
  );
}
