"use client";

import { discountPercent, saleDateLabel } from "@/lib/catalog/pricing";
import { useState } from "react";
import Link from "next/link";
import { Check, Info, Minus, Plus, ShoppingBasket } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import { useAddToCart } from "@/components/shop/useAddToCart";
import { formatTry } from "@/lib/catalog/query";
import { perKgLabel } from "@/lib/catalog/unit-price";
import type { Product } from "@/lib/catalog/types";
import { useSite } from "@/components/layout/SiteProvider";
import { productMessage, whatsappUrl } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";

/** Gramaj selector + prefilled WhatsApp enquiry (desktop inline, mobile sticky bar). */
export function ProductPurchase({ product }: { product: Product }) {
  const site = useSite();
  const firstAvailable = product.variants.findIndex((v) => v.available);
  // Quick shopping: the cheapest size with a price is chosen already; the customer can change it.
  const cheapestIdx = product.variants.reduce((best, v, i) => (v.available && typeof v.priceTry === "number" && (best < 0 || v.priceTry < product.variants[best].priceTry!) ? i : best), -1);
  const [selected, setSelected] = useState<number>(cheapestIdx >= 0 ? cheapestIdx : firstAvailable);
  const variant = selected >= 0 ? product.variants[selected] : undefined;
  const message = productMessage(product.name, variant?.label);
  const href = whatsappUrl(site.whatsappNumber, message);
  const unavailableVariants = product.variants.filter((v) => !v.available);
  const priced = product.variants.filter((v) => v.available && typeof v.priceTry === "number");
  const cheapest = priced.length ? priced.reduce((a, b) => (b.priceTry! < a.priceTry! ? b : a)) : null;
  const add = useAddToCart();
  const cart = useCart();
  // "Sepete Ekle" only for options that have a price and are in stock.
  const orderable = (v: { available: boolean; priceTry?: number }) => v.available && typeof v.priceTry === "number";
  const canOrder = site.orders.enabled && product.status !== "unavailable" && product.variants.some(orderable);
  const variantOrderable = !variant || orderable(variant);
  const showAdd = canOrder && variantOrderable;
  const [qty, setQty] = useState(1);
  const [needVariant, setNeedVariant] = useState(false);
  const addToCart = () => {
    if (!variant || !orderable(variant)) {
      setNeedVariant(true);
      document.getElementById(`variant-${firstAvailable}`)?.focus();
      return;
    }
    add(product, variant.label, qty);
    setQty(1);
  };

  const onRadioKey = (e: React.KeyboardEvent, index: number) => {
    if (!["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(e.key)) return;
    e.preventDefault();
    const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
    const n = product.variants.length;
    for (let step = 1; step <= n; step++) {
      const next = (index + dir * step + n) % n;
      if (product.variants[next].available) {
        setSelected(next);
        (document.getElementById(`variant-${next}`) as HTMLElement | null)?.focus();
        return;
      }
    }
  };

  return (
    <div>
      {product.variants.length > 0 && (
        <fieldset className="mt-4">
          <legend className="sr-only">Gramaj seçimi</legend>
          <div role="radiogroup" aria-label="Gramaj" className="grid grid-cols-3 gap-2">
            {product.variants.map((v, i) => {
              const isSel = i === selected;
              const tabbable = isSel || (selected < 0 && i === firstAvailable);
              return (
                <button
                  key={v.label}
                  id={`variant-${i}`}
                  type="button"
                  role="radio"
                  aria-checked={isSel}
                  aria-disabled={!v.available}
                  tabIndex={tabbable ? 0 : -1}
                  onClick={() => {
                    if (!v.available) return;
                    setSelected(i);
                    setNeedVariant(false);
                  }}
                  onKeyDown={(e) => onRadioKey(e, i)}
                  className={cn(
                    "relative inline-flex min-h-[60px] min-w-0 flex-col items-center justify-center rounded-xl border px-2 text-[15px] font-bold leading-tight transition-colors",
                    isSel && "border-forest-950 bg-forest-950 text-white",
                    !isSel && v.available && "border-line bg-white text-ink-900 hover:border-forest-900",
                    !v.available && "cursor-not-allowed border-dashed border-line bg-cream-100 text-ink-600 line-through",
                  )}
                >
                  {isSel && <Check aria-hidden="true" className="absolute right-1.5 top-1.5 h-3.5 w-3.5 text-gold-400" />}
                  {v.label}
                  {v.available && typeof v.priceTry === "number" && <span className={cn("mt-0.5 text-[13px] font-semibold tabular-nums", isSel ? "text-gold-200" : "text-ink-600")}>{formatTry(v.priceTry)}</span>}
                  {!v.available && <span className="sr-only"> (şu anda seçilemiyor)</span>}
                </button>
              );
            })}
          </div>
          {unavailableVariants.length > 0 && (
            <p className="mt-3 flex items-start gap-2 text-sm text-ink-600">
              <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
              {unavailableVariants.map((v) => v.label).join(", ")} seçeneği şu anda seçilemiyor; güncel durum için WhatsApp’tan sorabilirsiniz.
            </p>
          )}
          {selected < 0 && (
            <p role={needVariant ? "alert" : undefined} className={cn("mt-3 text-sm", needVariant ? "font-semibold text-error" : "text-ink-600")}>
              {canOrder ? "Sepete eklemek veya WhatsApp’tan sormak için bir gramaj seçin." : "Mesajınıza eklemek için bir gramaj seçin."}
            </p>
          )}
        </fieldset>
      )}

      <div className="mt-4">
        {variant?.priceTry !== undefined ? (
          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-display text-[32px] font-extrabold leading-none tabular-nums text-ink-900">{formatTry(variant.priceTry)}</span>
            {variant.regularTry != null && (
              <>
                <s className="font-display text-[18px] font-bold text-sale">
                  <span className="sr-only">Normal fiyat </span>
                  {formatTry(variant.regularTry)}
                </s>
                <span className="rounded-md bg-sale px-2 py-1 text-[13px] font-bold uppercase leading-none text-white">%{discountPercent(variant.priceTry, variant.regularTry)} İndirim</span>
              </>
            )}
            <span className="w-full text-[13px] text-ink-600">
              {[saleDateLabel(variant.saleStartsAt, variant.saleEndsAt) && variant.regularTry != null ? `İndirim: ${saleDateLabel(variant.saleStartsAt, variant.saleEndsAt)}` : null, perKgLabel(variant.label, variant.priceTry), "KDV dahil"].filter(Boolean).join(" · ")}
            </span>
          </p>
        ) : !variant && cheapest ? (
          <p className="font-display text-[26px] font-extrabold text-ink-900">{formatTry(cheapest.priceTry!)}’den başlayan</p>
        ) : (
          <>
            <p className="text-lg font-semibold text-ink-900">Fiyat için iletişime geçin</p>
            <p className="text-sm text-ink-600">Güncel fiyat ve stok WhatsApp’tan teyit edilir.</p>
          </>
        )}
      </div>

      {canOrder && !variantOrderable && (
        <p className="mt-4 flex items-start gap-2 text-sm text-ink-900">
          <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
          Bu gramajın fiyatı sitede yok; online sipariş için fiyatı olan bir gramaj seçin veya WhatsApp’tan sorun.
        </p>
      )}

      {showAdd && (
        <div className="mt-5 hidden items-center gap-3 lg:flex">
          <QtyStepper value={qty} onChange={setQty} />
          <button type="button" onClick={addToCart} className="btn-gold min-h-[52px] flex-1 whitespace-nowrap rounded-full px-6 text-[17px] font-bold">
            Sepete ekle{variant?.priceTry !== undefined ? ` · ${formatTry(variant.priceTry * qty)}` : ""}
          </button>
        </div>
      )}

      <div className="mt-4">
        <WhatsAppCta href={href} product={product.slug} variant={variant?.label} secondary={showAdd} />
        <MessagePreview message={message} />
      </div>

      {/* Phones: one bottom bar — stepper + "Sepete ekle · ₺…" */}
      {showAdd && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white px-3 pt-3 shadow-[0_-6px_20px_rgba(15,42,34,.10)] lg:hidden" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
          <div className="flex items-center gap-2.5">
            <QtyStepper value={qty} onChange={setQty} />
            <button type="button" onClick={addToCart} className="btn-gold min-h-[52px] min-w-0 flex-1 whitespace-nowrap rounded-full px-3 text-[16px] font-bold min-[380px]:text-[17px]">
              {variant?.priceTry !== undefined ? `Sepete ekle · ${formatTry(variant.priceTry * qty)}` : "Gramaj seçin"}
            </button>
            {cart.count > 0 && (
              <Link href="/sepet" aria-label={`Sepete git, ${cart.count} ürün`} className="relative grid h-[52px] w-[52px] shrink-0 place-items-center rounded-full bg-forest-950 text-white">
                <ShoppingBasket aria-hidden="true" className="h-5 w-5" />
                <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-gold-400 px-1 text-[11px] font-bold text-forest-950">{cart.count > 99 ? "99+" : cart.count}</span>
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function QtyStepper({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex h-[52px] shrink-0 items-center rounded-full border border-line bg-cream-50" role="group" aria-label="Adet">
      <button type="button" onClick={() => onChange(Math.max(1, value - 1))} disabled={value <= 1} aria-label="Adedi azalt" className="flex h-full w-11 items-center justify-center text-forest-900 disabled:opacity-40">
        <Minus aria-hidden="true" className="h-4 w-4" />
      </button>
      <span aria-live="polite" className="w-7 text-center text-[17px] font-bold tabular-nums text-ink-900">
        {value}
      </span>
      <button type="button" onClick={() => onChange(Math.min(99, value + 1))} disabled={value >= 99} aria-label="Adedi artır" className="flex h-full w-11 items-center justify-center text-forest-900 disabled:opacity-40">
        <Plus aria-hidden="true" className="h-4 w-4" />
      </button>
    </div>
  );
}

function WhatsAppCta({ href, label, product, variant, secondary }: { href: string; label?: string; product: string; variant?: string; secondary?: boolean }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" data-wa-source="urun" data-wa-product={product} data-wa-variant={variant} className={cn(secondary ? "btn-secondary" : "btn-primary", "w-full text-[16px]")}>
      <WhatsAppIcon className="h-6 w-6" />
      {label ?? "WhatsApp’tan Sor"}
      <span className="sr-only"> (WhatsApp yeni sekmede açılır)</span>
    </a>
  );
}

function MessagePreview({ message }: { message: string }) {
  return (
    <div className="mt-3 text-sm text-ink-600">
      <p>
        Açılacak düzenlenebilir mesaj: <span className="italic text-ink-900">“{message}”</span>
      </p>
      <p className="mt-2">WhatsApp üzerinden yazmanız sipariş onayı anlamına gelmez; stok ve fiyatı mağazamız sizinle teyit eder.</p>
    </div>
  );
}
