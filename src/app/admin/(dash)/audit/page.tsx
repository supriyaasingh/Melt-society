import { requireAdminPage } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const metadata = { title: "Audit log" };

export default async function AuditPage() {
  await requireAdminPage("viewAudit");
  const logs = await prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 300, include: { adminUser: { select: { name: true } } } });
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-semibold">Audit log</h1>
      <p className="text-sm text-cocoa/60">Every sign-in and admin change is recorded (latest 300). IP addresses are stored only as keyed hashes.</p>
      <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-cocoa/10">
        <table className="w-full min-w-[700px] text-sm">
          <thead className="bg-cocoa/5 text-left text-xs uppercase text-cocoa/60"><tr><th className="p-3">When</th><th>Who</th><th>Action</th><th>Target</th><th>Details</th></tr></thead>
          <tbody>{logs.map((l) => (
            <tr key={l.id} className="border-t border-cocoa/5 align-top">
              <td className="whitespace-nowrap p-3 text-cocoa/60">{l.createdAt.toLocaleString("en-IN")}</td>
              <td>{l.adminUser?.name ?? "—"}</td>
              <td className="font-mono text-xs">{l.action}</td>
              <td className="text-xs">{l.entityType}{l.entityId && ` #${l.entityId}`}</td>
              <td className="max-w-sm truncate font-mono text-xs text-cocoa/60">{l.details ? JSON.stringify(l.details) : ""}</td>
            </tr>))}</tbody>
        </table>
      </div>
    </div>
  );
}
