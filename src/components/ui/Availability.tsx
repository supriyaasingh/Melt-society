import type { Availability as A } from "@/lib/catalogue";

const MAP: Record<A, { label: string; cls: string }> = {
  in_stock: { label: "In stock", cls: "bg-emerald-100 text-emerald-800" },
  low_stock: { label: "Only a few left", cls: "bg-caramel/20 text-caramel-dark" },
  out_of_stock: { label: "Sold out", cls: "bg-cocoa/10 text-cocoa/70" },
  coming_soon: { label: "Coming 2027", cls: "bg-berry/25 text-berry-deep" },
};

export function AvailabilityBadge({ value, className = "" }: { value: A; className?: string }) {
  const m = MAP[value];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${m.cls} ${className}`}>{m.label}</span>;
}
