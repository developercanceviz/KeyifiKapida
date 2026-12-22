"use client";

import { useCallback } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { useSite } from "@/components/layout/SiteProvider";
import type { Product } from "@/lib/catalog/types";
import { useDelivery } from "./DeliveryProvider";
import { useToast } from "./ToastProvider";
import { useCartDrawer } from "./CartDrawer";

/** Adds a gram option to the cart. As in the theme, the first add asks for the delivery address. */
export function useAddToCart() {
  const cart = useCart();
  const site = useSite();
  const delivery = useDelivery();
  const toast = useToast();
  const drawer = useCartDrawer();
  return useCallback(
    (p: Pick<Product, "slug" | "name" | "images" | "variants">, variant: string, qty = 1, opts: { quiet?: boolean } = {}) => {
      const v = p.variants.find((x) => x.label === variant);
      if (!site.orders.enabled || !v || !v.available || v.priceTry == null) return;
      const doAdd = () => {
        cart.add({ slug: p.slug, variant, name: p.name, image: p.images[0] ?? null, price: v.priceTry ?? null }, qty);
        if (!opts.quiet) toast(`${p.name} sepete eklendi`, { label: "Sepete git", onClick: () => drawer.setOpen(true) });
      };
      if (!delivery.address) {
        toast("Önce teslimat adresinizi seçin");
        delivery.openPicker(doAdd);
        return;
      }
      doAdd();
    },
    [cart, site.orders.enabled, delivery, toast, drawer],
  );
}
