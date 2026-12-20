import { requireAdminPage } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { razorpayConfigured } from "@/lib/razorpay";
import { SettingsForm } from "@/components/admin/SettingsForm";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireAdminPage("manageSettings");
  const s = await getSettings();
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-semibold">Store settings</h1>
      <div className={`rounded-2xl p-4 text-sm ring-1 ${razorpayConfigured() ? "bg-emerald-50 ring-emerald-200" : "bg-amber-50 ring-amber-200"}`}>
        <strong>Online payments (Razorpay): {razorpayConfigured() ? "configured ✓" : "not configured"}.</strong>{" "}
        {razorpayConfigured() ? "Customers can pay online at checkout." : "Add RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET to the server environment (never in this form or in code). Until then, online payment is hidden."}
      </div>
      <SettingsForm initial={s} />
    </div>
  );
}
