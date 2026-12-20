"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, ApiError } from "@/lib/api-client";
import { paiseToRupees } from "@/lib/money";
import type { SettingsInput } from "@/lib/validation";

export function SettingsForm({ initial }: { initial: SettingsInput }) {
  const router = useRouter();
  const [s, setS] = useState(initial);
  const [fee, setFee] = useState(paiseToRupees(initial.shippingFeePaise) || "0");
  const [free, setFree] = useState(paiseToRupees(initial.freeShippingThresholdPaise));
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const set = <K extends keyof SettingsInput>(k: K, v: SettingsInput[K]) => setS((x) => ({ ...x, [k]: v }));
  const toggle = (k: "preordersOpen" | "ordersEnabled" | "codEnabled" | "manualPaymentEnabled", label: string, hint: string) => (
    <label className="flex items-start gap-3 rounded-xl bg-cream/60 p-3">
      <input type="checkbox" className="mt-1 h-4 w-4 accent-cocoa" checked={s[k]} onChange={(e) => set(k, e.target.checked)} />
      <span><span className="block font-semibold">{label}</span><span className="text-xs text-cocoa/60">{hint}</span></span>
    </label>
  );
  const text = (k: keyof SettingsInput, label: string, ph = "") => (
    <label className="block text-sm font-semibold">{label}<input className="input mt-1 !py-2 font-normal" placeholder={ph} value={String(s[k] ?? "")} onChange={(e) => set(k, e.target.value as never)} />{fields[k] && <span className="field-error">{fields[k]}</span>}</label>
  );
  return (
    <form className="grid gap-5 lg:grid-cols-2" onSubmit={async (e) => {
      e.preventDefault(); setMsg(null); setFields({});
      try {
        await api("/api/admin/settings", { method: "PUT", body: { ...s, shippingFeePaise: Math.round(Number(fee || 0) * 100), freeShippingThresholdPaise: free.trim() ? Math.round(Number(free) * 100) : null } });
        setMsg({ t: "Settings saved ✓", ok: true }); router.refresh();
      } catch (x) { setMsg({ t: x instanceof ApiError ? x.message : "Failed", ok: false }); if (x instanceof ApiError) setFields(x.fields ?? {}); }
    }}>
      <section className="space-y-3 rounded-2xl bg-white p-5 ring-1 ring-cocoa/10">
        <h2 className="font-display text-lg font-semibold">Selling</h2>
        {toggle("preordersOpen", "Pre-order registrations open", "Shows the waitlist form. No payment is taken.")}
        {toggle("ordersEnabled", "Ordering enabled", "Turns on add-to-cart and checkout. Keep off until launch.")}
        {toggle("codEnabled", "Cash on delivery", "Offer COD at checkout.")}
        {toggle("manualPaymentEnabled", "Manual payment (bank/UPI transfer)", "Customers pay you directly; mark orders paid yourself.")}
        <label className="block text-sm font-semibold">Manual payment instructions<textarea rows={3} className="input mt-1 font-normal" value={s.manualPaymentInstructions} onChange={(e) => set("manualPaymentInstructions", e.target.value)} placeholder="UPI ID / bank details shown after ordering" /></label>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block text-sm font-semibold">Shipping fee (₹)<input className="input mt-1 !py-2" inputMode="decimal" value={fee} onChange={(e) => setFee(e.target.value)} /></label>
          <label className="block text-sm font-semibold">Free shipping over (₹)<input className="input mt-1 !py-2" inputMode="decimal" placeholder="none" value={free} onChange={(e) => setFree(e.target.value)} /></label>
          <label className="block text-sm font-semibold">Max qty per item<input type="number" min={1} max={20} className="input mt-1 !py-2" value={s.maxQuantityPerItem} onChange={(e) => set("maxQuantityPerItem", Number(e.target.value))} /></label>
        </div>
      </section>
      <section className="space-y-3 rounded-2xl bg-white p-5 ring-1 ring-cocoa/10">
        <h2 className="font-display text-lg font-semibold">Brand & contact (public)</h2>
        {text("announcement", "Announcement bar")}
        {text("launchDateLabel", "Launch label", "2027")}
        {text("businessEmail", "Business email", "[TO BE ADDED]")}
        {text("supportPhone", "Customer support phone", "[TO BE ADDED]")}
        {text("supportHours", "Support hours", "e.g. Mon–Sat, 10am–7pm")}
        {text("instagramHandle", "Instagram handle (without @)", "[TO BE ADDED]")}
        <p className="text-xs text-cocoa/55">These appear publicly. Founders&apos; personal numbers belong in Founders → private fields, not here.</p>
      </section>
      <div className="lg:col-span-2 flex items-center gap-4">
        <button className="btn-cocoa">Save settings</button>
        {msg && <p className={`text-sm font-semibold ${msg.ok ? "text-emerald-700" : "text-rose-700"}`} role="status">{msg.t}</p>}
      </div>
    </form>
  );
}
