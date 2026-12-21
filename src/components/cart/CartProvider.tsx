"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

/** Display snapshot only — prices are re-read from the database on the cart and checkout pages. */
export interface CartItem {
  slug: string;
  variant: string;
  qty: number;
  name: string;
  image: { src: string; alt: string } | null;
  price: number | null;
}

interface CartCtx {
  items: CartItem[];
  count: number;
  ready: boolean;
  add: (item: Omit<CartItem, "qty">, qty?: number) => void;
  setQty: (slug: string, variant: string, qty: number) => void;
  remove: (slug: string, variant: string) => void;
  clear: () => void;
  /** Shown after "Sepete ekle" so the buyer gets feedback */
  lastAdded: { name: string; variant: string; at: number } | null;
}

const KEY = "kk_cart_v1";
const MAX_QTY = 99;
const MAX_LINES = 30;
const Ctx = createContext<CartCtx | null>(null);

export function useCart(): CartCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart must be used inside CartProvider");
  return c;
}

function read(): CartItem[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v)
      ? v
          .filter((i) => i && typeof i.slug === "string" && typeof i.variant === "string" && Number.isInteger(i.qty) && i.qty > 0)
          .slice(0, MAX_LINES)
          .map((i) => ({ ...i, qty: Math.min(i.qty, MAX_QTY) }))
      : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [lastAdded, setLastAdded] = useState<CartCtx["lastAdded"]>(null);

  useEffect(() => {
    setItems(read());
    setReady(true);
    // Keep tabs in sync.
    const onStorage = (e: StorageEvent) => e.key === KEY && setItems(read());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const commit = useCallback((next: CartItem[]) => {
    setItems(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* private mode / quota — cart still works for this page view */
    }
  }, []);

  const value = useMemo<CartCtx>(() => {
    const same = (i: CartItem, slug: string, variant: string) => i.slug === slug && i.variant === variant;
    return {
      items,
      ready,
      lastAdded,
      count: items.reduce((n, i) => n + i.qty, 0),
      add: (item, qty = 1) => {
        const cur = read();
        const existing = cur.find((i) => same(i, item.slug, item.variant));
        const next = existing
          ? cur.map((i) => (same(i, item.slug, item.variant) ? { ...i, ...item, qty: Math.min(MAX_QTY, i.qty + qty) } : i))
          : cur.length >= MAX_LINES
            ? cur
            : [...cur, { ...item, qty: Math.min(MAX_QTY, qty) }];
        commit(next);
        setLastAdded({ name: item.name, variant: item.variant, at: Date.now() });
      },
      setQty: (slug, variant, qty) => commit(read().map((i) => (same(i, slug, variant) ? { ...i, qty: Math.max(1, Math.min(MAX_QTY, qty)) } : i))),
      remove: (slug, variant) => commit(read().filter((i) => !same(i, slug, variant))),
      clear: () => commit([]),
    };
  }, [items, ready, lastAdded, commit]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
