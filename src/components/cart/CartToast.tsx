"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, X } from "lucide-react";
import { useCart } from "./CartProvider";

/** Short confirmation after "Sepete ekle", with a link to the cart. */
export function CartToast() {
  const { lastAdded } = useCart();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!lastAdded) return;
    setVisible(true);
    const t = setTimeout(() => setVisible(false), 4500);
    return () => clearTimeout(t);
  }, [lastAdded]);

  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 md:bottom-6 md:justify-end md:px-6">
      {visible && lastAdded && (
        <div className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-card border border-success/30 bg-white p-4 shadow-card">
          <CheckCircle2 aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-success" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-forest-900">Sepete eklendi</p>
            <p className="truncate text-sm text-ink-600">
              {lastAdded.name} · {lastAdded.variant}
            </p>
            <Link href="/sepet" className="mt-2 inline-flex min-h-[36px] items-center font-semibold text-forest-900 underline underline-offset-4" onClick={() => setVisible(false)}>
              Sepete git
            </Link>
          </div>
          <button type="button" onClick={() => setVisible(false)} aria-label="Kapat" className="flex h-8 w-8 items-center justify-center rounded-md text-ink-600 hover:bg-cream-100">
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
