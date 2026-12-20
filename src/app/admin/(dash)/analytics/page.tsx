import { requireAdminPage } from "@/lib/auth";
import { breakdowns, dailySeries, overviewStats, parseRange } from "@/lib/admin-stats";
import { Panel, Stat } from "@/components/admin/Stat";
import { BarList, LineChart } from "@/components/admin/Charts";
import { RangePicker } from "@/components/admin/RangePicker";

export const metadata = { title: "Analytics" };

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireAdminPage("viewAnalytics");
  const range = parseRange((await searchParams).range);
  const [s, series, b] = await Promise.all([overviewStats(range), dailySeries(range), breakdowns(range)]);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">Analytics</h1>
          <p className="max-w-2xl text-sm text-cocoa/60">First-party, privacy-conscious: only visitors who opted in are counted; no IPs, names or ad trackers. Orders & pre-orders come straight from the database.</p>
        </div>
        <RangePicker range={range} base="/admin/analytics" />
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Sessions" value={s.sessions} />
        <Stat label="Unique visitors" value={s.uniqueVisitors} />
        <Stat label="Page views" value={s.pageViews} />
        <Stat label="Browsing now" value={s.liveNow} />
        <Stat label="Conversion" value={s.conversionRate == null ? "—" : `${(s.conversionRate * 100).toFixed(1)}%`} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Page views per day"><LineChart label="Page views" data={series.map((d) => ({ date: d.date, value: d.views }))} /></Panel>
        <Panel title="Orders per day"><LineChart label="Orders" data={series.map((d) => ({ date: d.date, value: d.orders }))} /></Panel>
        <Panel title="Conversion funnel"><BarList items={b.funnel} /></Panel>
        <Panel title="Traffic sources"><BarList items={b.sources} /></Panel>
        <Panel title="Devices"><BarList items={b.devices} /></Panel>
        <Panel title="Popular pages"><BarList items={b.pages} /></Panel>
        <Panel title="Product page views"><BarList items={b.productViews} /></Panel>
        <Panel title="Pre-order interest by product (all-time)"><BarList items={b.preorderInterest} /></Panel>
      </div>
    </div>
  );
}
