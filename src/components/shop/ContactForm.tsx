"use client";

import Link from "next/link";
import { useState } from "react";
import { Field, useSubmit, zodFields } from "@/components/forms/Field";
import { contactSchema } from "@/lib/validation";

export function ContactForm() {
  const { busy, error, fields, setFields, submit } = useSubmit<{ ok: true }>("/api/contact");
  const [type, setType] = useState("GENERAL");
  const [done, setDone] = useState(false);
  if (done) return <div role="status" className="py-10 text-center"><p className="font-display text-3xl">Message received! ♡</p><p className="mt-2 text-cocoa/70">We&apos;ll get back to you soon.</p></div>;
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const body = { type, name: fd.get("name"), email: fd.get("email"), phone: fd.get("phone") || "", company: fd.get("company") || undefined, subject: fd.get("subject"), message: fd.get("message"), acceptPrivacy: fd.get("acceptPrivacy") === "on", website: fd.get("website") || undefined };
        const parsed = contactSchema.safeParse(body);
        if (!parsed.success) return setFields(zodFields(parsed.error.issues));
        if (await submit(body)) setDone(true);
      }}
    >
      <fieldset>
        <legend className="label">What&apos;s this about?</legend>
        <div className="flex flex-wrap gap-2">
          {[["GENERAL", "Say hello"], ["SUPPORT", "Order support"], ["BUSINESS", "Business enquiry"]].map(([v, l]) => (
            <button type="button" key={v} aria-pressed={type === v} onClick={() => setType(v)} className={`rounded-full border-2 px-4 py-2 text-sm font-semibold transition ${type === v ? "border-cocoa bg-cocoa text-cream" : "border-cocoa/15"}`}>{l}</button>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" name="name" autoComplete="name" error={fields.name} />
        <Field label="Email" name="email" type="email" autoComplete="email" error={fields.email} />
        <Field label="Phone (optional)" name="phone" type="tel" autoComplete="tel" error={fields.phone} />
        {type === "BUSINESS" && <Field label="Company (optional)" name="company" autoComplete="organization" error={fields.company} />}
      </div>
      <Field label="Subject" name="subject" error={fields.subject} maxLength={160} />
      <Field as="textarea" label="Message" name="message" error={fields.message} maxLength={4000} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <label className="flex gap-2 text-sm"><input type="checkbox" name="acceptPrivacy" className="mt-1 accent-cocoa" /><span>I agree to my details being used to reply to this message (<Link href="/legal/privacy" className="underline">privacy policy</Link>).</span></label>
      {fields.acceptPrivacy && <p className="field-error">{fields.acceptPrivacy}</p>}
      {error && <p className="rounded-xl bg-berry-deep/10 p-3 text-sm font-semibold text-berry-deep" role="alert">{error}</p>}
      <button className="btn-cocoa" disabled={busy}>{busy ? "Sending…" : "Send message"}</button>
    </form>
  );
}
