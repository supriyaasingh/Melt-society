"use client";

import { useRouter } from "next/navigation";
import { Field, useSubmit } from "@/components/forms/Field";

export function LoginForm() {
  const router = useRouter();
  const { busy, error, submit } = useSubmit<{ ok: true }>("/api/admin/auth/login");
  return (
    <form
      className="mt-6 space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        if (await submit({ email: fd.get("email"), password: fd.get("password") })) {
          router.replace("/admin");
          router.refresh();
        }
      }}
    >
      <Field label="Email" name="email" type="email" autoComplete="username" required />
      <Field label="Password" name="password" type="password" autoComplete="current-password" required />
      {error && <p className="rounded-xl bg-berry-deep/10 p-3 text-sm font-semibold text-berry-deep" role="alert">{error}</p>}
      <button className="btn-cocoa w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
