import Link from "next/link";
import { requireAdminPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatINR } from "@/lib/money";
import { Pill } from "@/components/admin/Stat";
import type { Prisma } from "@/generated/prisma/client";

export const metadata = { title: "Orders" };
const STATUSES = ["PENDING", "CONFIRMED", "PREPARING", "SHIPPED", "DELIVERED", "CANCELLED"] as const;

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  await requireAdminPage("viewOrders");
  const sp = await searchParams;
  const status = STATUSES.find((s) => s === sp.status);
  const q = sp.q?.trim().slice(0, 80);
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.OrderWhereInput = {
    ...(status ? { status } : {}),
    ...(q ? { OR: [{ orderNumber: { contains: q } }, { customerName: { contains: q } }, { customerEmail: { contains: q } }, { customerPhone: { contains: q } }] } : {}),
  };
  const [orders, total] = await Promise.all([
    prisma.order.findMany({ where, orderBy: { createdAt: "desc" }, take: 25, skip: (page - 1) * 25, include: { _count: { select: { items: true } } } }),
    prisma.order.count({ where }),
  ]);
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-semibold">Orders <span className="text-lg text-cocoa/50">({total})</span></h1>
      <form className="flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Order #, name, email, phone" className="input !w-72 !py-2" />
        <select name="status" defaultValue={status ?? ""} className="input !w-44 !py-2"><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        <button className="btn-cocoa !py-2">Filter</button>
      </form>
      <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-cocoa/10">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-cocoa/5 text-left text-xs uppercase tracking-wider text-cocoa/60"><tr><th className="p-3">Order</th><th>Customer</th><th>Items</th><th>Amount</th><th>Payment</th><th>Status</th><th>Date</th></tr></thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-t border-cocoa/5 hover:bg-cream/50">
                <td className="p-3"><Link className="font-semibold underline" href={`/admin/orders/${o.id}`}>{o.orderNumber}</Link></td>
                <td>{o.customerName}<div className="text-xs text-cocoa/50">{o.customerEmail}</div></td>
                <td>{o._count.items}</td>
                <td className="tabular-nums">{formatINR(o.totalPaise)}</td>
                <td><span className="text-xs">{o.paymentMethod}</span> <Pill value={o.paymentStatus} /></td>
                <td><Pill value={o.status} /></td>
                <td className="text-cocoa/60">{o.createdAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</td>
              </tr>
            ))}
            {orders.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-cocoa/50">No orders found.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex gap-2 text-sm">
        {page > 1 && <Link className="underline" href={`?${new URLSearchParams({ ...(status && { status }), ...(q && { q }), page: String(page - 1) })}`}>← Newer</Link>}
        {page * 25 < total && <Link className="underline" href={`?${new URLSearchParams({ ...(status && { status }), ...(q && { q }), page: String(page + 1) })}`}>Older →</Link>}
      </div>
    </div>
  );
}
