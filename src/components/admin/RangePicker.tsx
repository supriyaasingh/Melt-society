import Link from "next/link";

export function RangePicker({ range, base }: { range: number; base: string }) {
  return (
    <div className="inline-flex rounded-full bg-white p-1 ring-1 ring-cocoa/10" role="group" aria-label="Date range">
      {[7, 30, 90].map((d) => (
        <Link key={d} href={`${base}?range=${d}`} aria-current={range === d ? "true" : undefined}
          className={`rounded-full px-3 py-1 text-sm font-semibold ${range === d ? "bg-cocoa text-cream" : "text-cocoa/70 hover:bg-cocoa/5"}`}>
          {d}d
        </Link>
      ))}
    </div>
  );
}
