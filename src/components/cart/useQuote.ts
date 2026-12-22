"use client";

import { useEffect, useState } from "react";
import { quoteCartAction } from "@/app/shop-actions";
import type { Quote, QuoteDestination, QuoteOptions } from "@/lib/orders/service";
import { useCart } from "./CartProvider";

/** Re-prices the local cart on the server whenever it (or the delivery address) changes (debounced). */
export function useQuote(dest?: QuoteDestination | null, opts?: Pick<QuoteOptions, "pickup" | "couponCode" | "giftWrap" | "phone">) {
  const { items, ready } = useCart();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const key = JSON.stringify([items.map((i) => [i.slug, i.variant, i.qty]), dest?.district ?? "", dest?.neighbourhood ?? "", !!opts?.pickup, opts?.couponCode ?? "", !!opts?.giftWrap, opts?.couponCode ? (opts?.phone ?? "") : ""]);

  useEffect(() => {
    if (!ready) return;
    if (items.length === 0) {
      setQuote(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const t = setTimeout(async () => {
      const r = await quoteCartAction(
        items.map(({ slug, variant, qty }) => ({ slug, variant, qty })),
        dest?.district ? dest : null,
        opts ? { pickup: !!opts.pickup, couponCode: opts.couponCode || undefined, giftWrap: !!opts.giftWrap, phone: opts.phone || undefined } : undefined,
      );
      if (cancelled) return;
      if (r.ok) {
        setQuote(r.data!);
        setError(null);
      } else setError(r.error);
      setLoading(false);
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready]);

  return { quote, error, loading: loading || !ready };
}
