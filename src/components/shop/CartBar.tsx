"use client";

import { usePathname } from "next/navigation";
import { ChevronRight, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import { formatTry } from "@/lib/catalog/query";
import { useCartDrawer } from "./CartDrawer";

/** Items total from the cart snapshot (the drawer and checkout re-read live prices). */
export function useCartTotal(): number {
  const { items } = useCart();
  return items.reduce((s, i) => s + (i.price ?? 0) * i.qty, 0);
}

/**
 * Phones: a bar fixed to the bottom of the screen whenever the cart has items,
 * so the cart is always one tap away (the header slides away on scroll).
 */
export function CartBar() {
  const cart = useCart();
  const drawer = useCartDrawer();
  const total = useCartTotal();
  const pathname = usePathname();
  const hidden = !cart.ready || cart.count === 0 || pathname === "/sepet" || pathname.startsWith("/urun/") || pathname.startsWith("/siparis") || pathname.startsWith("/hesabim");
  if (hidden) return null;
  return (
    <>
      {/* keeps the footer's last lines above the bar */}
      <div aria-hidden="true" className="h-[76px] md:hidden" />
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-3 pb-[max(10px,env(safe-area-inset-bottom))] pt-2.5 shadow-[0_-6px_20px_rgba(7,31,26,.10)] backdrop-blur md:hidden">
        <button
          type="button"
          onClick={() => drawer.setOpen(true)}
          aria-label={`Sepete git: ${cart.count} ürün${total > 0 ? `, ${formatTry(total)}` : ""}`}
          className="flex min-h-[52px] w-full items-center gap-3 rounded-lg bg-forest-900 px-3.5 text-left text-white hover:bg-forest-800"
        >
          <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10">
            <ShoppingBag aria-hidden="true" className="h-5 w-5" />
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold-400 px-1 text-[11px] font-bold text-forest-950">
              {cart.count > 99 ? "99+" : cart.count}
            </span>
          </span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block text-[13px] text-cream-100/80">Sepetim</span>
            <span className="block text-base font-bold tabular-nums">{total > 0 ? `${cart.count} ürün · ${formatTry(total)}` : `${cart.count} ürün`}</span>
          </span>
          <span className="flex shrink-0 items-center gap-0.5 text-[15px] font-bold">
            Sepete git <ChevronRight aria-hidden="true" className="h-5 w-5" />
          </span>
        </button>
      </div>
    </>
  );
}
