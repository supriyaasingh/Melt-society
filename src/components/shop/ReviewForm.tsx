"use client";

import { useState } from "react";
import { Field, useSubmit, zodFields } from "@/components/forms/Field";
import { reviewSchema } from "@/lib/validation";

export function ReviewForm({ productId }: { productId: number }) {
  const { busy, error, fields, setFields, submit } = useSubmit<{ ok: true }>("/api/reviews");
  const [rating, setRating] = useState(5);
  const [done, setDone] = useState(false);

  if (done) return <p className="rounded-2xl bg-berry/20 p-4 font-semibold">Thank you! Your review will appear once our team has had a look. ♡</p>;

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const body = { productId, rating, authorName: fd.get("authorName"), title: fd.get("title"), body: fd.get("body"), website: fd.get("website") };
        const parsed = reviewSchema.safeParse(body);
        if (!parsed.success) return setFields(zodFields(parsed.error.issues));
        if (await submit(body)) setDone(true);
      }}
    >
      <fieldset>
        <legend className="label">Your rating</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" aria-label={`${n} star${n > 1 ? "s" : ""}`} aria-pressed={rating === n} onClick={() => setRating(n)} className={`text-3xl transition ${n <= rating ? "text-caramel" : "text-cocoa/20"} hover:scale-110`}>
              ★
            </button>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" name="authorName" error={fields.authorName} maxLength={80} autoComplete="given-name" />
        <Field label="Title (optional)" name="title" error={fields.title} maxLength={120} />
      </div>
      <Field as="textarea" label="Your review" name="body" error={fields.body} maxLength={1000} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      {error && <p className="field-error">{error}</p>}
      <button className="btn-cocoa" disabled={busy}>{busy ? "Sending…" : "Submit review"}</button>
    </form>
  );
}
