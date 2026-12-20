import Link from "next/link";
import { requireAdminPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { Pill } from "@/components/admin/Stat";
import { ChocoArt } from "@/components/art/ChocoArt";

export const metadata = { title: "Products" };

export default async function ProductsPage() {
  await requireAdminPage("manageProducts");
  const products = await prisma.product.findMany({
    orderBy: [{ status: "asc" }, { sortOrder: "asc" }],
    include: { category: { select: { name: true } }, variants: { include: { inventory: true } }, images: { take: 1 } },
  });
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between"><h1 className="text-3xl font-semibold">Products</h1><Link href="/admin/products/new" className="btn-cocoa !py-2">+ New product</Link></div>
      <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-cocoa/10">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="bg-cocoa/5 text-left text-xs uppercase tracking-wider text-cocoa/60"><tr><th className="p-3">Product</th><th>Category</th><th>Price</th><th>Flavours</th><th>Stock</th><th>Status</th></tr></thead>
          <tbody>{products.map((p) => {
            const stock = p.variants.reduce((s, v) => s + (v.inventory?.quantity ?? 0), 0);
            const low = p.variants.some((v) => v.isActive && (v.inventory?.quantity ?? 0) <= (v.inventory?.lowStockThreshold ?? 5));
            return (
              <tr key={p.id} className="border-t border-cocoa/5">
                <td className="flex items-center gap-3 p-3">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-cream">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.images[0] ? <img src={p.images[0].url} alt="" className="h-full w-full object-cover" /> : <ChocoArt variant={p.artVariant} accent={p.accentColor} />}
                  </div>
                  <div><Link href={`/admin/products/${p.id}`} className="font-semibold underline">{p.name}</Link>{p.isDemo && <span className="ml-2 rounded bg-caramel/20 px-1.5 text-[10px] font-bold uppercase text-caramel-dark">Demo</span>}<div className="text-xs text-cocoa/50">/{p.slug}</div></div>
                </td>
                <td>{p.category.name}</td>
                <td>{p.pricePaise == null ? <span className="text-cocoa/50">Not set</span> : formatINR(p.pricePaise)}</td>
                <td>{p.variants.length}</td>
                <td className={low ? "font-semibold text-rose-700" : ""}>{stock}{low && " ⚠"}</td>
                <td><Pill value={p.status} /></td>
              </tr>);
          })}</tbody>
        </table>
      </div>
    </div>
  );
}
