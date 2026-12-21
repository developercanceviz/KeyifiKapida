"use client";

import { useState } from "react";
import { Clock } from "lucide-react";
import { useSite } from "@/components/layout/SiteProvider";
import { useDelivery } from "@/components/shop/DeliveryProvider";
import { useAddToCart } from "@/components/shop/useAddToCart";
import { Stepper } from "@/components/shop/CartDrawer";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { formatTry } from "@/lib/catalog/query";
import { pricePerKg } from "@/lib/catalog/unit-price";
import type { Product, ProductVariant } from "@/lib/catalog/types";
import { productMessage, whatsappUrl } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import { NotifyButton } from "./NotifyButton";

const orderable = (v: ProductVariant) => v.available && typeof v.priceTry === "number";
const tl0 = (n: number) => formatTry(n).replace(/,\d\d$/, "");

/** Theme buy box: price, gram buttons with prices, quantity, "Sepete ekle · ₺X", delivery time, WhatsApp. */
export function ProductPurchase({ product }: { product: Product }) {
  const site = useSite();
  const d = useDelivery();
  const add = useAddToCart();
  const out = product.status === "unavailable" || !product.variants.some((v) => v.available);
  const [label, setLabel] = useState(() => (product.variants.find(orderable) ?? product.variants.find((v) => v.available) ?? product.variants[0])?.label ?? "");
  const [qty, setQty] = useState(1);
  const v = product.variants.find((x) => x.label === label);
  const kg = v?.priceTry != null ? pricePerKg(v.label, v.priceTry) : null;
  const canAdd = site.orders.enabled && !out && !!v && orderable(v);
  const wa = whatsappUrl(site.whatsappNumber, productMessage(product.name, v?.label));

  return (
    <div className="mt-4">
      {v?.priceTry != null ? (
        <p className="flex flex-wrap items-baseline gap-x-2.5">
          <strong className="text-[30px] text-ink-900">{formatTry(v.priceTry)}</strong>
          <small className="text-[15px] text-ink-600">
            {v.label}
            {kg != null && ` · kilogramı ${tl0(kg)}`}
          </small>
        </p>
      ) : (
        <p className="text-lg font-semibold text-ink-900">Fiyat için WhatsApp’tan sorun</p>
      )}

      {product.variants.length > 1 && (
        <div role="radiogroup" aria-label="Gramaj" className="mt-3 flex flex-wrap gap-2">
          {product.variants.map((x) => (
            <button
              key={x.label}
              type="button"
              role="radio"
              aria-checked={x.label === label}
              disabled={!x.available}
              onClick={() => setLabel(x.label)}
              className={cn(
                "min-h-[50px] min-w-[86px] rounded-xl border px-3 text-[15px] font-bold leading-tight",
                x.label === label ? "border-forest-950 bg-forest-950 text-white" : "border-[#e6dcc4] bg-white text-ink-900",
                !x.available && "line-through opacity-50",
              )}
            >
              {x.label}
              {x.priceTry != null && <small className={cn("block text-[13px] font-medium", x.label === label ? "text-[#d5dfd9]" : "text-ink-600")}>{formatTry(x.priceTry)}</small>}
            </button>
          ))}
        </div>
      )}

      {out ? (
        <div className="mt-4">
          <p className="mb-2 font-semibold text-ink-900">Bu ürün şu anda tükendi.</p>
          <NotifyButton slug={product.slug} big />
        </div>
      ) : canAdd ? (
        <div className="mt-4 flex items-center gap-2.5">
          <Stepper qty={qty} name={product.name} onSet={(n) => setQty(Math.max(1, n))} />
          <button type="button" onClick={() => (add(product, label, qty), setQty(1))} className="btn-gold min-h-[52px] flex-1 text-[17px] font-extrabold">
            Sepete ekle · {formatTry(v!.priceTry! * qty)}
          </button>
        </div>
      ) : (
        site.orders.enabled && <p className="mt-4 text-sm text-ink-600">Bu gramaj sitede satışta değil; başka bir gramaj seçin ya da WhatsApp’tan sorun.</p>
      )}

      {site.orders.enabled && d.earliest && !out && (
        <p className="mt-3 flex items-center gap-2 text-[15px] text-ink-900">
          <Clock aria-hidden="true" className="h-[18px] w-[18px] text-forest-800" />
          {d.address && d.zone ? `${d.address.neighbourhood} için en erken ${d.earliest}` : `En erken teslimat: ${d.earliest}`}
        </p>
      )}

      <a
        href={wa}
        target="_blank"
        rel="noopener noreferrer"
        data-wa-source="urun"
        data-wa-product={product.slug}
        data-wa-variant={v?.label}
        className="mt-3 inline-flex min-h-[44px] items-center gap-2 font-bold text-[#1f7a4d] underline-offset-4 hover:underline"
      >
        <WhatsAppIcon className="h-5 w-5" />
        WhatsApp’tan sor
        <span className="sr-only"> (yeni sekmede açılır)</span>
      </a>
    </div>
  );
}
