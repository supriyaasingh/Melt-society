import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { ContactForm } from "@/components/shop/ContactForm";

export const metadata: Metadata = { title: "Contact", description: "Questions, support, collaborations and business enquiries." };

export default async function ContactPage() {
  const s = await getSettings();
  return (
    <div className="container-melt py-14">
      <p className="eyebrow text-caramel-dark">Contact</p>
      <h1 className="mt-3 text-5xl font-semibold sm:text-6xl">Let&apos;s talk <span className="font-hand text-berry-dark">chocolate.</span></h1>
      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_360px]">
        <div className="card p-6 sm:p-8"><ContactForm /></div>
        <aside className="space-y-4">
          <div className="card p-6">
            <h2 className="text-xl font-semibold">Customer support</h2>
            <p className="mt-2 text-sm text-cocoa/75">Order questions, delivery, allergies — use the form (choose “Order support”) and we&apos;ll get back to you.</p>
            {s.supportPhone && <p className="mt-2 text-sm">Phone: <a className="font-semibold underline" href={`tel:${s.supportPhone}`}>{s.supportPhone}</a></p>}
            {s.supportHours && <p className="text-sm text-cocoa/60">{s.supportHours}</p>}
          </div>
          <div className="card p-6">
            <h2 className="text-xl font-semibold">Email</h2>
            {s.businessEmail ? <a href={`mailto:${s.businessEmail}`} className="mt-2 block font-semibold underline">{s.businessEmail}</a> : <p className="mt-2 text-sm text-cocoa/60">Our business email is coming soon — the form reaches us directly in the meantime.</p>}
          </div>
          <div className="card p-6">
            <h2 className="text-xl font-semibold">Business enquiries</h2>
            <p className="mt-2 text-sm text-cocoa/75">Corporate gifting, events, cafés and collaborations — pick “Business enquiry” in the form and tell us about your idea.</p>
          </div>
          <div className="card bg-berry/30 p-6">
            <h2 className="text-xl font-semibold">Instagram</h2>
            {s.instagramHandle ? <a href={`https://instagram.com/${s.instagramHandle}`} target="_blank" rel="noopener noreferrer" className="mt-2 block font-semibold underline">@{s.instagramHandle} ↗</a> : <p className="mt-2 text-sm text-cocoa/70">Our Instagram is launching soon.</p>}
          </div>
        </aside>
      </div>
    </div>
  );
}
