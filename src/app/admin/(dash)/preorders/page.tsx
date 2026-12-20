import Link from "next/link";
import { requireAdminPage } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { Pill } from "@/components/admin/Stat";
import { StatusSelect } from "@/components/admin/StatusSelect";
import { PreorderToggle } from "@/components/admin/PreorderToggle";
import type { Prisma } from "@/generated/prisma/client";

export const metadata = { title: "Pre-orders" };
const STATUSES = ["REGISTERED", "CONTACTED", "CONVERTED", "CANCELLED"] as const;

export default async function PreordersPage({ searchParams }: { searchParams: Promise<{ q?: string; product?: string; status?: string; page?: string }> }) {
  const admin = await requireAdminPage("viewPreorders");
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 80);
  const productId = Number(sp.product) || undefined;
  const status = STATUSES.find((s) => s === sp.status);
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.PreorderWhereInput = {
    ...(q ? { OR: [{ name: { contains: q } }, { email: { contains: q } }, { phone: { contains: q } }, { reference: { contains: q } }, { city: { contains: q } }] } : {}),
    ...(productId ? { items: { some: { productId } } } : {}),
    ...(status ? { status } : {}),
  };
  const [rows, total, products, settings] = await Promise.all([
    prisma.preorder.findMany({ where, orderBy: { createdAt: "desc" }, take: 50, skip: (page - 1) * 50, include: { items: { include: { product: { select: { name: true } } } } } }),
    prisma.preorder.count({ where }),
    prisma.product.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    getSettings(),
  ]);
  const qs = new URLSearchParams({ ...(q && { q }), ...(productId && { product: String(productId) }), ...(status && { status }) }).toString();
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">Pre-orders <span className="text-lg text-cocoa/50">({total})</span></h1>
        <div className="flex flex-wrap items-center gap-3">
          {can(admin.role, "exportPreorders") && <PreorderToggle open={settings.preordersOpen} />}
          {can(admin.role, "exportPreorders") && <a href={`/api/admin/preorders/export?${qs}`} className="btn-ghost !py-2">Export CSV</a>}
        </div>
      </div>
      <form className="flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Search name, email, phone, ref" className="input !w-64 !py-2" />
        <select name="product" defaultValue={productId ?? ""} className="input !w-56 !py-2"><option value="">All products</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <select name="status" defaultValue={status ?? ""} className="input !w-44 !py-2"><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        <button className="btn-cocoa !py-2">Filter</button>
      </form>
      <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-cocoa/10">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="bg-cocoa/5 text-left text-xs uppercase tracking-wider text-cocoa/60"><tr><th className="p-3">Ref</th><th>Name</th><th>Contact</th><th>Interested in</th><th>Marketing</th><th>Status</th><th>Date</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-cocoa/5 align-top">
                <td className="p-3 font-mono text-xs">{r.reference}</td>
                <td>{r.name}{r.city && <div className="text-xs text-cocoa/50">{r.city}</div>}{r.message && <div className="mt-1 max-w-xs text-xs italic text-cocoa/60">“{r.message}”</div>}</td>
                <td><a className="underline" href={`mailto:${r.email}`}>{r.email}</a><div className="text-xs">{r.phone}</div></td>
                <td>{r.items.length ? r.items.map((i) => i.product.name).join(", ") : <span className="text-cocoa/40">—</span>}</td>
                <td>{r.marketingConsent ? "Yes" : "No"}</td>
                <td><StatusSelect label="Pre-order status" url={`/api/admin/preorders/${r.id}`} field="status" value={r.status} options={[...STATUSES]} /></td>
                <td className="text-cocoa/60">{r.createdAt.toLocaleDateString("en-IN")}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-cocoa/50">No registrations found.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex gap-3 text-sm">
        {page > 1 && <Link className="underline" href={`?${qs}&page=${page - 1}`}>← Newer</Link>}
        {page * 50 < total && <Link className="underline" href={`?${qs}&page=${page + 1}`}>Older →</Link>}
      </div>
      <p className="text-xs text-cocoa/50">Status legend: <Pill value="REGISTERED" /> <Pill value="CONTACTED" /> <Pill value="CONVERTED" /> <Pill value="CANCELLED" /></p>
    </div>
  );
}
