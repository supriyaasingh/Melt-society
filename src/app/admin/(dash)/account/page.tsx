import { requireAdminPage } from "@/lib/auth";
import { PasswordForm } from "@/components/admin/PasswordForm";

export const metadata = { title: "Account" };

export default async function AccountPage() {
  const admin = await requireAdminPage();
  return (
    <div className="max-w-md space-y-5">
      <h1 className="text-3xl font-semibold">Your account</h1>
      <p className="text-sm text-cocoa/60">{admin.email} · {admin.role}</p>
      <PasswordForm />
    </div>
  );
}
