"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/api-client";

export function Field({
  label,
  name,
  error,
  hint,
  as = "input",
  className = "",
  children,
  ...rest
}: {
  label: string;
  name: string;
  error?: string;
  hint?: string;
  as?: "input" | "textarea" | "select";
  className?: string;
  children?: React.ReactNode;
} & React.InputHTMLAttributes<HTMLInputElement> &
  React.TextareaHTMLAttributes<HTMLTextAreaElement> &
  React.SelectHTMLAttributes<HTMLSelectElement>) {
  const id = `f-${name}`;
  // Hide a server/client error once the user edits the field; show again on the next submit.
  const [hidden, setHidden] = useState(false);
  const [prevError, setPrevError] = useState(error);
  if (error !== prevError) {
    setPrevError(error);
    setHidden(false);
  }
  if (hidden) error = undefined;
  const common = {
    id,
    name,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-err` : hint ? `${id}-hint` : undefined,
    className: `input ${error ? "input-error" : ""}`,
  };
  return (
    <div className={className} onChange={() => prevError && setHidden(true)}>
      <label htmlFor={id} className="label">
        {label}
      </label>
      {as === "textarea" ? (
        <textarea {...common} rows={4} {...(rest as React.TextareaHTMLAttributes<HTMLTextAreaElement>)} />
      ) : as === "select" ? (
        <select {...common} {...(rest as React.SelectHTMLAttributes<HTMLSelectElement>)}>
          {children}
        </select>
      ) : (
        <input {...common} {...(rest as React.InputHTMLAttributes<HTMLInputElement>)} />
      )}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-cocoa/55">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** Submit JSON to an API route; exposes field errors from server validation. */
export function useSubmit<T>(url: string) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const submit = async (body: unknown): Promise<T | null> => {
    setBusy(true);
    setError(null);
    setFields({});
    try {
      return await api<T>(url, { body });
    } catch (e) {
      if (e instanceof ApiError) {
        setError(e.message);
        setFields(e.fields ?? {});
      } else setError("Network error — please try again.");
      return null;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, fields, setFields, submit };
}

/** Convert a zod error into a field map (client-side pre-validation). */
export function zodFields(issues: { path: PropertyKey[]; message: string }[]) {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const k = i.path.map(String).join(".");
    if (!out[k]) out[k] = i.message;
  }
  return out;
}
