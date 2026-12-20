import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth";
import { LoginForm } from "@/components/admin/LoginForm";
import { Logo } from "@/components/ui/Logo";

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin");
  return (
    <div className="grid min-h-screen place-items-center bg-cocoa p-6">
      <div className="w-full max-w-sm rounded-3xl bg-cream p-8 shadow-melt">
        <Logo />
        <h1 className="mt-6 text-2xl font-semibold">Admin sign in</h1>
        <p className="mt-1 text-sm text-cocoa/60">Authorised team members only.</p>
        <LoginForm />
      </div>
    </div>
  );
}
