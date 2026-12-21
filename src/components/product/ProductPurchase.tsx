"use client";

import { useState } from "react";
import { Check, Info, Minus, Plus, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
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
    cart.add({ slug: product.slug, variant: variant.label, name: product.name, image: product.images[0] ?? null, price: variant.priceTry ?? null }, qty);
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
            {formatTry(variant.priceTry)}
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
          <div role="radiogroup" aria-label="Gramaj" className="flex flex-wrap gap-2">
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
                    "inline-flex min-h-[44px] min-w-[76px] items-center justify-center gap-1.5 rounded-lg border px-4 text-[15px] font-semibold transition-colors",
                    isSel && "border-forest-900 bg-forest-900 text-white",
                    !isSel && v.available && "border-line bg-white text-forest-900 hover:border-forest-900",
                    !v.available && "cursor-not-allowed border-dashed border-line bg-cream-100 text-ink-600 line-through",
                  )}
                >
                  {isSel && <Check aria-hidden="true" className="h-4 w-4" />}
                  {v.label}
                  {v.available && typeof v.priceTry === "number" && <span className={cn("text-xs font-medium", isSel ? "text-cream-100" : "text-ink-600")}>· {formatTry(v.priceTry)}</span>}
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
          <button type="button" onClick={addToCart} className="btn-gold min-h-[48px] flex-1 px-6 text-[16px] font-bold">
            <ShoppingBag aria-hidden="true" className="h-5 w-5" />
            Sepete Ekle
          </button>
        </div>
      )}

      <div className="mt-3 hidden md:block">
        <WhatsAppCta href={href} product={product.slug} variant={variant?.label} secondary={showAdd} />
        <MessagePreview message={message} />
      </div>

      {/* Mobile sticky CTA */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-cream-50/95 px-5 pt-3 backdrop-blur md:hidden" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
        {showAdd ? (
          <div className="flex gap-2">
            <button type="button" onClick={addToCart} className="btn-gold min-h-[48px] flex-1 text-[16px] font-bold">
              <ShoppingBag aria-hidden="true" className="h-5 w-5" />
              {variant ? `Sepete Ekle · ${variant.label}` : "Sepete Ekle"}
            </button>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              data-wa-source="urun"
              data-wa-product={product.slug}
              data-wa-variant={variant?.label}
              aria-label="WhatsApp’tan sor (yeni sekmede açılır)"
              className="btn-secondary min-h-[48px] w-14 shrink-0 px-0"
            >
              <WhatsAppIcon className="h-6 w-6" />
            </a>
          </div>
        ) : (
          <WhatsAppCta href={href} product={product.slug} variant={variant?.label} label={variant ? `WhatsApp’tan Sor · ${variant.label}` : undefined} />
        )}
      </div>
      <div className="md:hidden">
        <MessagePreview message={message} />
      </div>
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
