"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, ApiError } from "@/lib/api-client";
import { track } from "@/lib/track";
import type { CartView } from "@/lib/cart";

type Toast = { id: number; message: string; tone: "ok" | "error" };

type CartCtx = {
  cart: CartView | null;
  loading: boolean;
  open: boolean;
  setOpen: (v: boolean) => void;
  bump: number;
  add: (variantId: number, quantity: number, productId?: number) => Promise<boolean>;
  update: (variantId: number, quantity: number) => Promise<void>;
  refresh: () => Promise<void>;
  toast: (message: string, tone?: "ok" | "error") => void;
};

const Ctx = createContext<CartCtx | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartView | null>(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [bump, setBump] = useState(0);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((message: string, tone: "ok" | "error" = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);

  const refresh = useCallback(async () => {
    try {
      setCart(await api<CartView>("/api/cart"));
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    // Initial cart load (state is set asynchronously, after the request resolves).
    api<CartView>("/api/cart").then(setCart).catch(() => {});
  }, []);

  const add = useCallback(
    async (variantId: number, quantity: number, productId?: number) => {
      setLoading(true);
      try {
        const res = await api<CartView & { notice?: string }>("/api/cart", { body: { variantId, quantity } });
        setCart(res);
        setBump((b) => b + 1);
        track("ADD_TO_CART", { productId });
        toast(res.notice ?? "Added to your cart — yum! 🍫");
        return true;
      } catch (e) {
        toast(e instanceof ApiError ? e.message : "Couldn't add that right now", "error");
        return false;
      } finally {
        setLoading(false);
      }
    },
    [toast],
  );

  const update = useCallback(
    async (variantId: number, quantity: number) => {
      setLoading(true);
      try {
        setCart(await api<CartView>("/api/cart", { method: "PATCH", body: { variantId, quantity } }));
      } catch (e) {
        toast(e instanceof ApiError ? e.message : "Couldn't update your cart", "error");
        await refresh();
      } finally {
        setLoading(false);
      }
    },
    [toast, refresh],
  );

  const value = useMemo(
    () => ({ cart, loading, open, setOpen, bump, add, update, refresh, toast }),
    [cart, loading, open, bump, add, update, refresh, toast],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[80] flex flex-col items-center gap-2 px-4" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.tone === "error" ? "alert" : "status"}
            className={`pointer-events-auto rounded-full px-5 py-3 text-sm font-semibold shadow-melt ${
              t.tone === "error" ? "bg-berry-deep text-white" : "bg-cocoa text-cream"
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart must be used inside CartProvider");
  return c;
}
