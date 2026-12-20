import { requireAdminPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { TeamManager } from "@/components/admin/TeamManager";

export const metadata = { title: "Team & access" };

export default async function TeamPage() {
  const me = await requireAdminPage("manageAdmins");
  const users = await prisma.adminUser.findMany({ orderBy: { createdAt: "asc" }, select: { id: true, name: true, email: true, role: true, isActive: true, lastLoginAt: true, lockedUntil: true } });
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-semibold">Team & access</h1>
      <p className="text-sm text-cocoa/60"><strong>Owner</strong>: everything. <strong>Manager</strong>: products, orders, pre-orders, analytics, founders. <strong>Staff</strong>: orders, pre-orders & messages only.</p>
      <TeamManager meId={me.id} users={users.map((u) => ({ ...u, lastLoginAt: u.lastLoginAt?.toISOString() ?? null, locked: !!u.lockedUntil && u.lockedUntil > new Date() }))} />
    </div>
  );
}
