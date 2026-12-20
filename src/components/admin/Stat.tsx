export function Stat({ label, value, sub, accent = false }: { label: string; value: string | number; sub?: string; accent?: boolean }) {
  return (
    <div className={`rounded-2xl p-4 ring-1 ${accent ? "bg-cocoa text-cream ring-cocoa" : "bg-white ring-cocoa/10"}`}>
      <p className={`text-xs font-semibold uppercase tracking-wider ${accent ? "text-cream/70" : "text-cocoa/55"}`}>{label}</p>
      <p className="mt-1 font-display text-3xl font-semibold tabular-nums">{value}</p>
      {sub && <p className={`mt-0.5 text-xs ${accent ? "text-cream/60" : "text-cocoa/50"}`}>{sub}</p>}
    </div>
  );
}

export function Panel({ title, children, action, className = "" }: { title: string; children: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl bg-white p-5 ring-1 ring-cocoa/10 ${className}`}>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="font-display text-lg font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

const TONES: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-900", CONFIRMED: "bg-sky-100 text-sky-900", PREPARING: "bg-violet-100 text-violet-900",
  SHIPPED: "bg-indigo-100 text-indigo-900", DELIVERED: "bg-emerald-100 text-emerald-900", CANCELLED: "bg-stone-200 text-stone-700",
  PAID: "bg-emerald-100 text-emerald-900", FAILED: "bg-rose-100 text-rose-900", REFUNDED: "bg-stone-200 text-stone-700", AUTHORIZED: "bg-sky-100 text-sky-900",
  REGISTERED: "bg-sky-100 text-sky-900", CONTACTED: "bg-violet-100 text-violet-900", CONVERTED: "bg-emerald-100 text-emerald-900",
  ACTIVE: "bg-emerald-100 text-emerald-900", DRAFT: "bg-amber-100 text-amber-900", ARCHIVED: "bg-stone-200 text-stone-700",
  NEW: "bg-rose-100 text-rose-900", IN_PROGRESS: "bg-sky-100 text-sky-900", RESOLVED: "bg-emerald-100 text-emerald-900", SPAM: "bg-stone-200 text-stone-700",
  APPROVED: "bg-emerald-100 text-emerald-900", REJECTED: "bg-stone-200 text-stone-700",
};

export function Pill({ value }: { value: string }) {
  return <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${TONES[value] ?? "bg-stone-100"}`}>{value.replace("_", " ")}</span>;
}
