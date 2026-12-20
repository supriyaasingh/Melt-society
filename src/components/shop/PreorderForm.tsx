"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Field, useSubmit, zodFields } from "@/components/forms/Field";
import { preorderSchema } from "@/lib/validation";
import { ChocoArt } from "@/components/art/ChocoArt";

type P = { id: number; name: string; artVariant: string; accentColor: string; category: { name: string } };

export function PreorderForm({ products, preselect }: { products: P[]; preselect?: number }) {
  const [picked, setPicked] = useState<number[]>(preselect && products.some((p) => p.id === preselect) ? [preselect] : []);
  const [done, setDone] = useState<{ reference: string; alreadyRegistered: boolean } | null>(null);
  const { busy, error, fields, setFields, submit } = useSubmit<{ reference: string; alreadyRegistered: boolean }>("/api/preorders");
  const toggle = (id: number) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <AnimatePresence mode="wait">
      {done ? (
        <motion.div key="done" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="card p-10 text-center" role="status">
          <ChocoArt variant="gift" className="mx-auto w-40" />
          <h2 className="mt-4 text-4xl font-semibold">You&apos;re on the list! ♡</h2>
          <p className="mt-3 text-cocoa/75">{done.alreadyRegistered ? "Looks like you'd already joined — we've updated your picks." : "Welcome to the Society."} Your reference is <strong>{done.reference}</strong>.</p>
          <p className="mt-2 text-sm text-cocoa/60">We&apos;ll contact you when pre-orders open. No payment has been taken.</p>
          <Link href="/shop" className="btn-cocoa mt-6">Browse the collection</Link>
        </motion.div>
      ) : (
        <motion.form
          key="form"
          noValidate
          className="space-y-8"
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const body = {
              name: fd.get("name"), email: fd.get("email"), phone: fd.get("phone"), city: fd.get("city"), message: fd.get("message"),
              productIds: picked, acceptPrivacy: fd.get("acceptPrivacy") === "on", marketingConsent: fd.get("marketingConsent") === "on", website: fd.get("website") || undefined,
            };
            const parsed = preorderSchema.safeParse(body);
            if (!parsed.success) return setFields(zodFields(parsed.error.issues));
            const r = await submit(body);
            if (r) {
              setDone(r);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }
          }}
        >
          <fieldset>
            <legend className="text-2xl font-semibold">What are you craving?</legend>
            <p className="mt-1 text-sm text-cocoa/60">Pick as many as you like (optional).</p>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {products.map((p) => {
                const on = picked.includes(p.id);
                return (
                  <motion.button
                    type="button"
                    key={p.id}
                    aria-pressed={on}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => toggle(p.id)}
                    className={`relative rounded-3xl border-2 p-3 text-left transition ${on ? "border-cocoa bg-berry/25" : "border-cocoa/10 bg-white/70 hover:border-cocoa/30"}`}
                  >
                    <ChocoArt variant={p.artVariant} accent={p.accentColor} className="mx-auto w-20" />
                    <p className="mt-1 text-sm font-semibold leading-tight">{p.name}</p>
                    <p className="text-[11px] text-cocoa/55">{p.category.name}</p>
                    {on && <span className="absolute right-3 top-3 grid h-6 w-6 place-items-center rounded-full bg-cocoa text-xs text-cream">✓</span>}
                  </motion.button>
                );
              })}
            </div>
          </fieldset>
          <div className="card space-y-4 p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name" name="name" autoComplete="name" error={fields.name} required />
              <Field label="Phone" name="phone" type="tel" autoComplete="tel" error={fields.phone} required />
              <Field label="Email" name="email" type="email" autoComplete="email" error={fields.email} required />
              <Field label="City (optional)" name="city" autoComplete="address-level2" error={fields.city} />
            </div>
            <Field as="textarea" label="Anything else? (optional)" name="message" error={fields.message} maxLength={500} placeholder="Gifting plans, flavour wishes, bulk orders…" />
            <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
            <label className="flex gap-2 text-sm">
              <input type="checkbox" name="acceptPrivacy" className="mt-1 accent-cocoa" />
              <span>I agree that The Melt Society can store these details to contact me about my pre-order, as described in the <Link href="/legal/privacy" className="underline" target="_blank">privacy policy</Link>.</span>
            </label>
            {fields.acceptPrivacy && <p className="field-error">{fields.acceptPrivacy}</p>}
            <label className="flex gap-2 text-sm text-cocoa/75">
              <input type="checkbox" name="marketingConsent" className="mt-1 accent-cocoa" />
              <span>Also send me launch news & offers (optional).</span>
            </label>
            {error && <p className="rounded-xl bg-berry-deep/10 p-3 text-sm font-semibold text-berry-deep" role="alert">{error}</p>}
            <button className="btn-cocoa w-full !py-4 sm:w-auto" disabled={busy}>{busy ? "Saving your spot…" : "Join the waitlist ♡"}</button>
          </div>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
