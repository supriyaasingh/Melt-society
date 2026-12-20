import { requireAdminPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { StatusSelect } from "@/components/admin/StatusSelect";
import { Pill } from "@/components/admin/Stat";

export const metadata = { title: "Messages" };

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  await requireAdminPage("manageMessages");
  const t = (await searchParams).type;
  const type = (["GENERAL", "SUPPORT", "BUSINESS"] as const).find((x) => x === t);
  const msgs = await prisma.contactMessage.findMany({ where: type ? { type } : {}, orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 200 });
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-semibold">Messages</h1>
      <div className="flex gap-2 text-sm">{["", "GENERAL", "SUPPORT", "BUSINESS"].map((x) => <a key={x} href={x ? `?type=${x}` : "?"} className={`rounded-full px-3 py-1 ring-1 ring-cocoa/15 ${(type ?? "") === x ? "bg-cocoa text-cream" : "bg-white"}`}>{x ? x.toLowerCase() : "all"}</a>)}</div>
      {msgs.length === 0 && <p className="rounded-2xl bg-white p-8 text-center text-cocoa/50">No messages.</p>}
      {msgs.map((m) => (
        <article key={m.id} className="rounded-2xl bg-white p-4 ring-1 ring-cocoa/10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm"><Pill value={m.type} /> <strong className="ml-1">{m.subject}</strong></p>
            <StatusSelect label="Message status" url={`/api/admin/messages/${m.id}`} field="status" value={m.status} options={["NEW", "IN_PROGRESS", "RESOLVED", "SPAM"]} />
          </div>
          <p className="mt-1 text-xs text-cocoa/60">{m.name} · <a className="underline" href={`mailto:${m.email}`}>{m.email}</a>{m.phone && ` · ${m.phone}`}{m.company && ` · ${m.company}`} · {m.createdAt.toLocaleString("en-IN")}</p>
          <p className="mt-2 whitespace-pre-line text-sm">{m.message}</p>
        </article>
      ))}
    </div>
  );
}
