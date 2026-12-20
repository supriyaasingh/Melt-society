"use client";
import { analyticsAllowed } from "./track";
/** Tiny fetch helper for same-origin JSON APIs. */
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}

function analyticsHeaders(): Record<string, string> {
  if (!analyticsAllowed()) return {};
  try {
    const sid = sessionStorage.getItem("ms_s");
    const vid = localStorage.getItem("ms_v");
    return sid && vid ? { "x-ms-sid": sid, "x-ms-vid": vid } : {};
  } catch {
    return {};
  }
}

export async function api<T = unknown>(url: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(url, {
    method: opts.method ?? (opts.body ? "POST" : "GET"),
    headers: opts.body ? { "Content-Type": "application/json", ...analyticsHeaders() } : undefined,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    credentials: "same-origin",
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || "Something went wrong", res.status, data.fields);
  return data as T;
}
