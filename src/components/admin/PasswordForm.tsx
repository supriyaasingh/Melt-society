"use client";

import { Field, useSubmit } from "@/components/forms/Field";
import { useState } from "react";

export function PasswordForm() {
  const { busy, error, fields, submit } = useSubmit<{ ok: true }>("/api/admin/auth/password");
  const [ok, setOk] = useState(false);
  return (
    <form className="space-y-4 rounded-2xl bg-white p-5 ring-1 ring-cocoa/10" onSubmit={async (e) => {
      e.preventDefault(); setOk(false);
      const form = e.currentTarget; const fd = new FormData(form);
      if (await submit({ currentPassword: fd.get("currentPassword"), newPassword: fd.get("newPassword") })) { setOk(true); form.reset(); }
    }}>
      <Field label="Current password" name="currentPassword" type="password" autoComplete="current-password" error={fields.currentPassword} />
      <Field label="New password" name="newPassword" type="password" autoComplete="new-password" error={fields.newPassword} hint="12+ characters with upper- and lower-case letters and numbers." />
      {error && !Object.keys(fields).length && <p className="field-error">{error}</p>}
      {ok && <p className="text-sm font-semibold text-emerald-700">Password changed. Other devices have been signed out.</p>}
      <button className="btn-cocoa" disabled={busy}>Change password</button>
    </form>
  );
}
