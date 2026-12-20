import { requireAdminPage } from "@/lib/auth";
import { AdminNav } from "@/components/admin/AdminNav";

export default async function DashLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdminPage();
  return (
    <div className="lg:flex">
      <AdminNav admin={{ name: admin.name, email: admin.email, role: admin.role }} />
      <main className="min-w-0 flex-1 p-4 sm:p-8">{children}</main>
    </div>
  );
}
