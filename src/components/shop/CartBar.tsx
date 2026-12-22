"use client";

import { useCart } from "@/components/cart/CartProvider";

/** Items total from the cart snapshot (the drawer and checkout re-read live prices). */
export function useCartTotal(): number {
  const { items } = useCart();
  return items.reduce((s, i) => s + (i.price ?? 0) * i.qty, 0);
}
