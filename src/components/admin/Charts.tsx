"use client";

import { useState } from "react";

/** Single-series daily line with crosshair tooltip + table view. One hue (milk chocolate) on cream. */
export function LineChart({ data, label }: { data: { date: string; value: number }[]; label: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 640, H = 200, P = { l: 36, r: 12, t: 12, b: 26 };
  const max = Math.max(1, ...data.map((d) => d.value));
  const nice = Math.ceil(max / 4) * 4 || 4;
  const x = (i: number) => P.l + (i * (W - P.l - P.r)) / Math.max(1, data.length - 1);
  const y = (v: number) => H - P.b - (v / nice) * (H - P.t - P.b);
  const path = data.map((d, i) => `${i ? "L" : "M"}${x(i)},${y(d.value)}`).join("");
  const area = `${path}L${x(data.length - 1)},${H - P.b}L${x(0)},${H - P.b}Z`;
  const total = data.reduce((s, d) => s + d.value, 0);
  const h = hover != null ? data[hover] : null;
  return (
    <figure>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${label}: ${total} in total over ${data.length} days`}
          onMouseLeave={() => setHover(null)}
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const px = ((e.clientX - r.left) / r.width) * W;
            setHover(Math.max(0, Math.min(data.length - 1, Math.round(((px - P.l) / (W - P.l - P.r)) * (data.length - 1)))));
          }}>
          {[0, 0.5, 1].map((t) => (
            <g key={t}>
              <line x1={P.l} x2={W - P.r} y1={y(nice * t)} y2={y(nice * t)} stroke="#351A16" strokeOpacity=".08" />
              <text x={P.l - 6} y={y(nice * t) + 4} textAnchor="end" fontSize="10" fill="#351A16" fillOpacity=".55">{nice * t}</text>
            </g>
          ))}
          <path d={area} fill="#75432E" fillOpacity=".1" />
          <path d={path} fill="none" stroke="#75432E" strokeWidth="2" strokeLinejoin="round" />
          {[0, Math.floor(data.length / 2), data.length - 1].map((i) => data[i] && (
            <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"} fontSize="10" fill="#351A16" fillOpacity=".55">
              {new Date(data[i].date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
            </text>
          ))}
          {h && hover != null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={P.t} y2={H - P.b} stroke="#351A16" strokeOpacity=".25" />
              <circle cx={x(hover)} cy={y(h.value)} r="5" fill="#75432E" stroke="#fff" strokeWidth="2" />
            </g>
          )}
        </svg>
        {h && hover != null && (
          <div className="pointer-events-none absolute top-0 rounded-lg bg-espresso px-2.5 py-1.5 text-xs text-cream shadow" style={{ left: `${(x(hover) / W) * 100}%`, transform: `translateX(${hover > data.length / 2 ? "-105%" : "5%"})` }}>
            <p className="font-semibold">{h.value} {label.toLowerCase()}</p>
            <p className="text-cream/70">{new Date(h.date).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</p>
          </div>
        )}
      </div>
      <details className="mt-2 text-xs text-cocoa/60">
        <summary className="cursor-pointer">View as table</summary>
        <table className="mt-2 w-full">
          <thead><tr><th className="text-left">Date</th><th className="text-right">{label}</th></tr></thead>
          <tbody>{data.map((d) => <tr key={d.date}><td>{d.date}</td><td className="text-right tabular-nums">{d.value}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}

/** Horizontal magnitude bars, one hue, values labelled in text ink. */
export function BarList({ items, empty = "No data yet" }: { items: { label: string; value: number }[]; empty?: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  if (!items.length || items.every((i) => i.value === 0)) return <p className="py-6 text-center text-sm text-cocoa/50">{empty}</p>;
  return (
    <ul className="space-y-2.5">
      {items.map((i) => (
        <li key={i.label} title={`${i.label}: ${i.value}`} className="group">
          <div className="flex justify-between gap-3 text-sm">
            <span className="truncate capitalize">{i.label}</span>
            <span className="font-semibold tabular-nums">{i.value.toLocaleString("en-IN")}</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-cocoa/5">
            <div className="h-2 rounded-full bg-milk transition-all group-hover:bg-cocoa" style={{ width: `${Math.max(2, (i.value / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
