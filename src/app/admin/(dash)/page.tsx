import Link from "next/link";
import { requireAdminPage } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { dailySeries, overviewStats, parseRange } from "@/lib/admin-stats";
import { formatINR } from "@/lib/money";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { Stat, Panel, Pill } from "@/components/admin/Stat";
import { LineChart, BarList } from "@/components/admin/Charts";
import { RangePicker } from "@/components/admin/RangePicker";

export const metadata = { title: "Overview" };

export default async function Overview({ searchParams }: { searchParams: Promise<{ range?: string; denied?: string }> }) {
  const admin = await requireAdminPage();
  const sp = await searchParams;
  const range = parseRange(sp.range);
  const [s, series, recent, settings, demoCount] = await Promise.all([
    overviewStats(range),
    dailySeries(range),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 6, select: { id: true, orderNumber: true, customerName: true, totalPaise: true, status: true, createdAt: true } }),
    getSettings(),
    prisma.product.count({ where: { isDemo: true } }),
  ]);
  const showAnalytics = can(admin.role, "viewAnalytics");
  return (
    <div className="space-y-6">
      {sp.denied && <p className="rounded-xl bg-rose-100 p-3 text-sm font-semibold text-rose-900" role="alert">You don&apos;t have permission to open that page.</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">Hello, {admin.name.split(" ")[0]} ♡</h1>
          <p className="text-sm text-cocoa/60">Pre-orders are <strong>{settings.preordersOpen ? "open" : "closed"}</strong> · Ordering is <strong>{settings.ordersEnabled ? "enabled" : "disabled"}</strong></p>
        </div>
        <RangePicker range={range} base="/admin" />
      </div>
      {demoCount > 0 && (
        <p className="rounded-xl border-2 border-dashed border-caramel bg-caramel/10 p-3 text-sm">
          <strong>{demoCount} placeholder product{demoCount > 1 ? "s" : ""}</strong> still marked as demo data. Review prices, ingredients and allergens in <Link className="underline" href="/admin/products">Products</Link> before launch.
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
        {showAnalytics && <Stat label="Unique visitors" value={s.uniqueVisitors.toLocaleString("en-IN")} sub={`${s.totalVisitors.toLocaleString("en-IN")} all-time`} />}
        {showAnalytics && <Stat label="Page views" value={s.pageViews.toLocaleString("en-IN")} sub={`last ${range} days`} />}
        {showAnalytics && <Stat label="Browsing now" value={s.liveNow} sub="active in last 5 min" />}
        <Stat label="Pre-orders" value={s.preorders} sub={`${s.totalPreorders} all-time`} accent />
        <Stat label="Orders" value={s.totalOrders} sub={`${s.pending} open`} />
        <Stat label="Revenue (paid)" value={formatINR(s.revenuePaise)} sub={`last ${range} days`} />
        <Stat label="Completed" value={s.completed} />
        <Stat label="Pending" value={s.pending} />
        <Stat label="Cancelled" value={s.cancelled} />
        {showAnalytics && <Stat label="Conversion" value={s.conversionRate == null ? "—" : `${(s.conversionRate * 100).toFixed(1)}%`} sub="sessions that ordered" />}
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        {showAnalytics && (
          <Panel title="Unique visitors per day" className="xl:col-span-2">
            <LineChart label="Visitors" data={series.map((d) => ({ date: d.date, value: d.visitors }))} />
            <p className="mt-2 text-xs text-cocoa/50">Counts only visitors who allowed analytics cookies.</p>
          </Panel>
        )}
        {showAnalytics && (
          <Panel title="Most viewed products">
            <BarList items={s.topViewed.map((t) => ({ label: t.name, value: t.count }))} empty="No product views recorded yet" />
          </Panel>
        )}
        <Panel title="Latest orders" className="xl:col-span-3" action={<Link href="/admin/orders" className="text-sm font-semibold underline">All orders</Link>}>
          {recent.length === 0 ? <p className="py-6 text-center text-sm text-cocoa/50">No orders yet.</p> : (
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <tbody>{recent.map((o) => (
                <tr key={o.id} className="border-t border-cocoa/5">
                  <td className="py-2"><Link href={`/admin/orders/${o.id}`} className="font-semibold underline">{o.orderNumber}</Link></td>
                  <td>{o.customerName}</td><td><Pill value={o.status} /></td>
                  <td className="text-right tabular-nums">{formatINR(o.totalPaise)}</td>
                  <td className="text-right text-cocoa/50">{o.createdAt.toLocaleDateString("en-IN")}</td>
                </tr>))}</tbody>
            </table></div>
          )}
        </Panel>
      </div>
    </div>
  );
}
