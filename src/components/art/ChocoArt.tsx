import { useId } from "react";

/**
 * Hand-built SVG chocolate illustrations used as on-brand placeholders until real
 * product photography is uploaded from the admin dashboard. Lightweight (no network
 * requests), crisp on every screen, and tinted per product via `accent`.
 */
export type ArtVariant = "bomb" | "coffee" | "bar" | "gift" | "strawberry";

type Props = { variant?: string; accent?: string; className?: string; title?: string };

export function ChocoArt({ variant = "bomb", accent = "#F6A6B5", className, title }: Props) {
  const uid = useId().replace(/[:«»]/g, "");
  const v = (["bomb", "coffee", "bar", "gift", "strawberry"].includes(variant) ? variant : "bomb") as ArtVariant;
  return (
    <svg viewBox="0 0 400 400" className={className} role="img" aria-label={title ?? "Chocolate illustration"}>
      <defs>
        <radialGradient id={`sph-${uid}`} cx="36%" cy="30%" r="75%">
          <stop offset="0%" stopColor={v === "coffee" ? "#7a4a34" : "#9c5d40"} />
          <stop offset="55%" stopColor={v === "coffee" ? "#3e2018" : "#5a3022"} />
          <stop offset="100%" stopColor="#211411" />
        </radialGradient>
        <linearGradient id={`bar-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6b3a28" />
          <stop offset="100%" stopColor="#2a1512" />
        </linearGradient>
        <linearGradient id={`box-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f4e2ca" />
          <stop offset="100%" stopColor="#dcc0a0" />
        </linearGradient>
        <radialGradient id={`berry-${uid}`} cx="40%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#ff6b7d" />
          <stop offset="100%" stopColor="#b5172f" />
        </radialGradient>
        <filter id={`soft-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      <ellipse cx="200" cy="338" rx="118" ry="16" fill="#211411" opacity=".22" filter={`url(#soft-${uid})`} />

      {(v === "bomb" || v === "coffee") && (
        <g>
          <circle cx="200" cy="205" r="122" fill={`url(#sph-${uid})`} />
          {/* glossy glaze cap with drips */}
          <path
            d="M86 168c18-62 74-92 114-92s96 30 114 92c-8 10-16 2-22 14-5 10-4 34-14 34s-8-24-16-26-8 14-18 14-8-22-18-22-10 30-22 30-10-26-20-28-8 12-18 10-8-18-16-18-10 10-18 4c-6-5-2-18-10-22-8-3-14 6-18 0z"
            fill={v === "coffee" ? "#2c1712" : "#3e1f17"}
            opacity=".85"
          />
          {/* drizzle */}
          <path
            d="M96 150c26-34 40 26 70-8s36 26 64-8 40 24 66-6 30 18 18 28"
            fill="none"
            stroke={v === "coffee" ? "#e9cfa9" : accent}
            strokeWidth="9"
            strokeLinecap="round"
          />
          <path
            d="M104 186c24-26 36 18 62-6s34 18 60-6 36 16 60-4"
            fill="none"
            stroke={v === "coffee" ? "#c98245" : "#fff3e5"}
            strokeWidth="5"
            strokeLinecap="round"
            opacity=".9"
          />
          {/* sprinkles / beans */}
          {v === "bomb" ? (
            <g>
              {[
                [150, 112, 20, accent],
                [196, 96, -30, "#fff3e5"],
                [236, 110, 40, "#c98245"],
                [176, 126, 70, "#fff3e5"],
                [262, 130, -10, accent],
                [128, 136, 50, "#c98245"],
              ].map(([x, y, r, c], i) => (
                <rect key={i} x={Number(x)} y={Number(y)} width="16" height="6" rx="3" fill={String(c)} transform={`rotate(${r} ${x} ${y})`} />
              ))}
              <rect x="186" y="62" width="30" height="24" rx="8" fill="#fffaf2" transform="rotate(-12 200 74)" />
            </g>
          ) : (
            <g>
              {[
                [92, 318, -20],
                [300, 312, 25],
                [330, 280, 70],
                [70, 280, -60],
              ].map(([x, y, r], i) => (
                <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
                  <ellipse rx="18" ry="12" fill="#4a2619" />
                  <path d="M-14 0c8-5 20 5 28 0" stroke="#211411" strokeWidth="3" fill="none" strokeLinecap="round" />
                </g>
              ))}
            </g>
          )}
          <ellipse cx="148" cy="150" rx="36" ry="16" fill="#fff" opacity=".18" transform="rotate(-35 148 150)" />
        </g>
      )}

      {v === "bar" && (
        <g>
          {[
            { x: 70, y: 150, r: -14 },
            { x: 168, y: 120, r: 8 },
            { x: 150, y: 210, r: -4 },
          ].map((p, i) => (
            <g key={i} transform={`rotate(${p.r} ${p.x + 70} ${p.y + 50})`}>
              <rect x={p.x} y={p.y} width="150" height="104" rx="10" fill={`url(#bar-${uid})`} />
              {[0, 1, 2].map((c) =>
                [0, 1].map((r) => (
                  <rect
                    key={`${c}-${r}`}
                    x={p.x + 10 + c * 46}
                    y={p.y + 10 + r * 46}
                    width="38"
                    height="38"
                    rx="5"
                    fill="#5a3022"
                    stroke="#8a5038"
                    strokeWidth="2"
                  />
                )),
              )}
              <path d={`M${p.x + 10} ${p.y + 6}h130`} stroke="#fff" strokeOpacity=".18" strokeWidth="3" strokeLinecap="round" />
            </g>
          ))}
          <path d="M120 120c20-10 40 10 60 0" stroke={accent} strokeWidth="6" fill="none" strokeLinecap="round" />
          {[
            [110, 320],
            [290, 318],
            [320, 300],
            [86, 300],
            [250, 330],
          ].map(([x, y], i) => (
            <path key={i} d={`M${x} ${y}l9-7 7 9-10 5z`} fill="#4a2619" />
          ))}
        </g>
      )}

      {v === "gift" && (
        <g>
          <rect x="104" y="196" width="192" height="134" rx="10" fill={`url(#box-${uid})`} />
          <rect x="92" y="164" width="216" height="44" rx="10" fill="#f8e9d6" />
          <rect x="186" y="164" width="28" height="166" fill={accent} />
          <rect x="92" y="178" width="216" height="16" fill={accent} opacity=".9" />
          <path d="M200 166c-30-48-86-40-70-12 10 18 46 16 70 12z" fill={accent} />
          <path d="M200 166c30-48 86-40 70-12-10 18-46 16-70 12z" fill={accent} />
          <path d="M200 166c-24-30-58-28-52-14" stroke="#fff" strokeOpacity=".4" strokeWidth="4" fill="none" />
          <circle cx="200" cy="166" r="12" fill="#e07a90" />
          {[
            [128, 248, "#5a3022"],
            [260, 262, "#3e1f17"],
            [150, 296, "#75432e"],
          ].map(([x, y, c], i) => (
            <g key={i} opacity=".22">
              <circle cx={Number(x)} cy={Number(y)} r="12" fill={String(c)} />
            </g>
          ))}
          <text x="200" y="280" textAnchor="middle" fontSize="20" fontFamily="var(--font-hand), cursive" fill="#75432e">
            made to melt
          </text>
        </g>
      )}

      {v === "strawberry" && (
        <g>
          {[
            { x: 140, y: 210, r: -18, s: 1 },
            { x: 262, y: 214, r: 16, s: 1.05 },
            { x: 200, y: 186, r: 0, s: 1.15 },
          ].map((b, i) => (
            <g key={i} transform={`translate(${b.x} ${b.y}) rotate(${b.r}) scale(${b.s})`}>
              <path d="M0 -70c40 0 62 30 54 66-8 38-34 74-54 74S-46 34-54-4C-62-40-40-70 0-70z" fill={`url(#berry-${uid})`} />
              {[
                [-20, -40],
                [10, -46],
                [30, -24],
                [-34, -14],
              ].map(([sx, sy], j) => (
                <ellipse key={j} cx={sx} cy={sy} rx="2.5" ry="4" fill="#ffd36e" />
              ))}
              <path d="M-56 -2c14 10 26-6 40 6s24-8 36 4 22-6 34-2c-4 34-30 64-54 64S-50 30-56-2z" fill="#3e1f17" />
              <path d="M-40 20c12-8 24 6 36-2s22 6 34-2" stroke={accent} strokeWidth="4" fill="none" strokeLinecap="round" />
              <path d="M-22-72c8-16 16-6 22-16 6 10 14 0 22 16-14-2-14 6-22 6s-8-8-22-6z" fill="#4f8a3c" />
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}
