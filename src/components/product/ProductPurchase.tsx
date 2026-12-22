"use client";

import { discountPercent, saleDateLabel } from "@/lib/catalog/pricing";
import { useState } from "react";
import { Check, Info, Minus, Plus, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import { useCartDrawer } from "@/components/shop/CartDrawer";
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
  // Explicit choice required when variants differ in price; otherwise preselect the first available.
  const pricesDiffer = new Set(product.variants.map((v) => v.priceTry ?? "none")).size > 1;
  const [selected, setSelected] = useState<number>(pricesDiffer ? -1 : firstAvailable);
  const variant = selected >= 0 ? product.variants[selected] : undefined;
  const message = productMessage(product.name, variant?.label);
  const href = whatsappUrl(site.whatsappNumber, message);
  const unavailableVariants = product.variants.filter((v) => !v.available);
  const priced = product.variants.filter((v) => v.available && typeof v.priceTry === "number");
  const cheapest = priced.length ? priced.reduce((a, b) => (b.priceTry! < a.priceTry! ? b : a)) : null;
  const add = useAddToCart();
  const cart = useCart();
  const drawer = useCartDrawer();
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
      <div className="mt-6 rounded-card border border-line bg-cream-100/60 p-4">
        {variant?.priceTry !== undefined ? (
          <p className="flex flex-wrap items-baseline gap-x-2 text-2xl font-semibold text-forest-900">
            {variant.regularTry != null && (
              <s className="text-lg font-normal text-ink-600">
                <span className="sr-only">Normal fiyat </span>
                {formatTry(variant.regularTry)}
              </s>
            )}
            {formatTry(variant.priceTry)}
            {variant.regularTry != null && (
              <span className="self-center rounded-full bg-gold-400 px-2.5 py-0.5 text-xs font-bold text-forest-950">
                %{discountPercent(variant.priceTry, variant.regularTry)} indirim{saleDateLabel(variant.saleStartsAt, variant.saleEndsAt) ? ` · ${saleDateLabel(variant.saleStartsAt, variant.saleEndsAt)}` : ""}
              </span>
            )}
            {perKgLabel(variant.label, variant.priceTry) && <span className="text-sm font-medium text-ink-600">({perKgLabel(variant.label, variant.priceTry)})</span>}
            <span className="text-xs font-normal text-ink-600">KDV dahil</span>
          </p>
        ) : !variant && cheapest ? (
          <p className="flex flex-wrap items-baseline gap-x-2 text-2xl font-semibold text-forest-900">
            {formatTry(cheapest.priceTry!)}’den başlayan
            {perKgLabel(cheapest.label, cheapest.priceTry!) && <span className="text-sm font-medium text-ink-600">({perKgLabel(cheapest.label, cheapest.priceTry!)})</span>}
          </p>
        ) : (
          <>
            <p className="text-lg font-semibold text-forest-900">Fiyat için iletişime geçin</p>
            <p className="text-sm text-ink-600">Güncel fiyat ve stok WhatsApp’tan teyit edilir.</p>
          </>
        )}
      </div>

      {product.variants.length > 0 && (
        <fieldset className="mt-6">
          <legend className="mb-3 text-sm font-semibold text-ink-900">Gramaj seçimi</legend>
          <div role="radiogroup" aria-label="Gramaj" className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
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
                    "relative inline-flex min-h-[56px] min-w-0 flex-col items-center justify-center rounded-lg border px-2 text-[15px] font-semibold leading-tight transition-colors sm:min-h-[44px] sm:min-w-[76px] sm:flex-row sm:gap-1.5 sm:px-4",
                    isSel && "border-forest-900 bg-forest-900 text-white",
                    !isSel && v.available && "border-line bg-white text-forest-900 hover:border-forest-900",
                    !v.available && "cursor-not-allowed border-dashed border-line bg-cream-100 text-ink-600 line-through",
                  )}
                >
                  {isSel && <Check aria-hidden="true" className="absolute right-1.5 top-1.5 h-3.5 w-3.5 sm:static sm:h-4 sm:w-4" />}
                  {v.label}
                  {v.available && typeof v.priceTry === "number" && <span className={cn("mt-0.5 text-xs font-medium sm:mt-0", isSel ? "text-cream-100" : "text-ink-600")}><span className="hidden sm:inline">· </span>{formatTry(v.priceTry)}</span>}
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

      {canOrder && !variantOrderable && (
        <p className="mt-4 flex items-start gap-2 text-sm text-ink-900">
          <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
          Bu gramajın fiyatı sitede yok; online sipariş için fiyatı olan bir gramaj seçin veya WhatsApp’tan sorun.
        </p>
      )}

      {showAdd && (
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <QtyStepper value={qty} onChange={setQty} />
          <button type="button" onClick={addToCart} className="btn-gold min-h-[48px] flex-1 whitespace-nowrap px-4 text-[16px] font-bold sm:px-6">
            <ShoppingBag aria-hidden="true" className="hidden h-5 w-5 min-[380px]:block" />
            Sepete Ekle
          </button>
        </div>
      )}

      <div className="mt-3">
        <WhatsAppCta href={href} product={product.slug} variant={variant?.label} secondary={showAdd} />
        <MessagePreview message={message} />
      </div>

      {/* Phones: one bottom bar — chosen gram + price, Sepete Ekle, cart */}
      {showAdd && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-3 pt-2.5 shadow-[0_-6px_20px_rgba(7,31,26,.10)] backdrop-blur md:hidden" style={{ paddingBottom: "max(10px, env(safe-area-inset-bottom))" }}>
          <div className="flex items-center gap-2.5">
            <div className="min-w-0 shrink-0 leading-tight">
              <span className="block text-xs text-ink-600">{variant ? variant.label : "Gramaj seçin"}</span>
              <span className="block whitespace-nowrap text-[15px] font-bold tabular-nums text-forest-900 min-[380px]:text-[17px]">
                {variant?.priceTry !== undefined ? formatTry(variant.priceTry * qty) : cheapest ? `${formatTry(cheapest.priceTry!)}’den` : ""}
              </span>
            </div>
            <button type="button" onClick={addToCart} className="btn-gold min-h-[48px] min-w-0 flex-1 whitespace-nowrap px-2 text-[15px] font-bold min-[380px]:px-3 min-[380px]:text-[16px]">
              <ShoppingBag aria-hidden="true" className="hidden h-5 w-5 shrink-0 min-[380px]:block" />
              Sepete Ekle
            </button>
            {cart.count > 0 && (
              <button
                type="button"
                onClick={() => drawer.setOpen(true)}
                aria-label={`Sepete git, ${cart.count} ürün`}
                className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-forest-900 text-white"
              >
                <ShoppingBag aria-hidden="true" className="h-5 w-5" />
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold-400 px-1 text-[11px] font-bold text-forest-950">
                  {cart.count > 99 ? "99+" : cart.count}
                </span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function QtyStepper({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex h-12 items-center rounded-lg border border-line bg-white" role="group" aria-label="Adet">
      <button type="button" onClick={() => onChange(Math.max(1, value - 1))} disabled={value <= 1} aria-label="Adedi azalt" className="flex h-full w-11 items-center justify-center text-forest-900 disabled:opacity-40">
        <Minus aria-hidden="true" className="h-4 w-4" />
      </button>
      <span aria-live="polite" className="w-8 text-center font-semibold tabular-nums text-forest-900">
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
