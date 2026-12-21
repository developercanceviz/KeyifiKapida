"use client";

import { useCart } from "@/components/cart/CartProvider";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { GENERIC_MESSAGE, whatsappUrl } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import { useSite } from "./SiteProvider";

/** Round WhatsApp button, bottom right (above the phone bottom bar and cart bar). */
export function WhatsAppFab() {
  const site = useSite();
  const cart = useCart();
  return (
    <a
      href={whatsappUrl(site.whatsappNumber, GENERIC_MESSAGE)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp’tan yazın"
      data-wa-source="fab"
      className={cn(
        "fixed right-[18px] z-[15] grid h-[52px] w-[52px] place-items-center rounded-full bg-[#1f8f4e] text-white shadow-[0_6px_18px_#0005] md:bottom-[22px] md:h-[58px] md:w-[58px]",
        cart.count && site.orders.enabled ? "bottom-[136px]" : "bottom-20",
      )}
    >
      <WhatsAppIcon className="h-7 w-7" />
    </a>
  );
}
