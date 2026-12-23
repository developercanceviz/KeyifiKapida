"use client";

import Link from "next/link";
import { useState } from "react";
import { Flame, Gift, Minus, Plus, Star, Trash2 } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import { useSite } from "@/components/layout/SiteProvider";
import { useAddToCart } from "@/components/shop/useAddToCart";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { SampleBadge, categoryIcons } from "@/components/ui/primitives";
import { formatTry } from "@/lib/catalog/query";
import { discountPercent } from "@/lib/catalog/pricing";
import type { Product } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";
import { BottomSheet } from "@/components/ui/BottomSheet";

export function availabilityLabel(p: Product): string {
  if (p.status === "unavailable") return "Şu anda mevcut değil";
  const prices = p.variants.map((v) => v.priceTry).filter((n): n is number => typeof n === "number");
  if (prices.length === p.variants.length && prices.length > 0) return `${formatTry(Math.min(...prices))}’den başlayan`;
  return "Fiyat için iletişime geçin";
}

/** Price without ",00" when it is a whole number ("₺449" / "₺449,90"). */
const tl = (n: number) => formatTry(n).replace(/,00$/, "");

/**
 * Quick-shopping card: square photo tile with a gold "+" in its corner, badge,
 * name, weight and a bold price. In the basket the "+" becomes a "– 1 +" stepper. Products with several priced sizes open a size sheet first.
 * The whole card is one link to the product (keyboard focus ring on the card).
 */
export function ProductCard({ product, headingLevel = "h3", priority = false }: { product: Product; headingLevel?: "h2" | "h3"; priority?: boolean }) {
  const Heading = headingLevel;
  const unavailable = product.status === "unavailable";
  const site = useSite();
  const cart = useCart();
  const add = useAddToCart();
  const [sizes, setSizes] = useState(false);
  const priced = product.variants.filter((v) => typeof v.priceTry === "number");
  const buyable = !unavailable && site.orders.enabled ? priced.filter((v) => v.available) : [];
  // Shown on the card: the cheapest priced size (and its sale, if any).
  const shown = [...(buyable.length ? buyable : priced)].sort((a, b) => a.priceTry! - b.priceTry!)[0];
  const onSale = !unavailable && shown?.regularTry != null ? shown : undefined;
  const single = buyable.length === 1 ? buyable[0] : undefined;
  const inCartSingle = single ? (cart.items.find((i) => i.slug === product.slug && i.variant === single.label)?.qty ?? 0) : 0;
  const inCartAll = cart.items.filter((i) => i.slug === product.slug).reduce((n, i) => n + i.qty, 0);
  const badge = onSale
    ? {
        text: `%${discountPercent(onSale.priceTry!, onSale.regularTry!)} İndirim`,
        cls: "bg-sale text-white",
      }
    : product.featured
      ? { text: "Çok Satan", cls: "bg-gold-400 text-forest-950", Icon: Star }
      : product.freshRoasted
        ? {
            text: "Taze",
            cls: "bg-gold-400 text-forest-950",
            Icon: Flame,
          }
        : product.giftable
          ? { text: "Hediyelik", cls: "bg-white text-forest-900", Icon: Gift }
          : null;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-line bg-white transition-shadow hover:shadow-card focus-within:shadow-card">
      <div className="relative m-1.5 mb-0 overflow-hidden rounded-lg">
        <ImageSlot
          image={product.images[0]}
          icon={categoryIcons[product.categoryIcon]}
          priority={priority}
          sizes="(max-width: 640px) 42vw, (max-width: 1024px) 28vw, 220px"
          className={cn("aspect-square w-full transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:group-hover:scale-100", unavailable && "opacity-55")}
        />
        {badge && (
          <span
            className={cn(
              "pointer-events-none absolute left-1.5 top-1.5 z-[1] inline-flex max-w-[calc(100%-12px)] items-center gap-0.5 rounded-md px-1.5 py-[3px] text-[11px] font-bold leading-none shadow-sm",
              badge.cls,
            )}
          >
            {badge.Icon && <badge.Icon aria-hidden="true" className="h-3 w-3 shrink-0" />}
            <span className="truncate">{badge.text}</span>
          </span>
        )}
        {buyable.length > 0 && !(single && inCartSingle > 0) && (
          <button
            type="button"
            onClick={() => (single ? add(product, single.label) : setSizes(true))}
            aria-label={single ? `${product.name} ${single.label} sepete ekle` : `${product.name}: boyut seçip sepete ekle`}
            className="absolute bottom-1.5 right-1.5 z-10 grid h-9 w-9 place-items-center rounded-lg bg-gold-400 text-forest-950 shadow-lift hover:bg-[#D3922C]"
          >
            <Plus aria-hidden="true" className="h-5 w-5" strokeWidth={2.75} />
            {!single && inCartAll > 0 && (
              <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-forest-950 px-1 text-[11px] font-bold text-white">
                {inCartAll}
              </span>
            )}
          </button>
        )}
        {single && inCartSingle > 0 && (
          <div role="group" aria-label={`${product.name} ${single.label} adedi`} className="absolute bottom-1.5 right-1.5 z-10 flex h-9 items-center rounded-full bg-gold-400 text-forest-950 shadow-lift">
            <button
              type="button"
              onClick={() => (inCartSingle <= 1 ? cart.remove(product.slug, single.label) : cart.setQty(product.slug, single.label, inCartSingle - 1))}
              aria-label={inCartSingle <= 1 ? `${product.name} sepetten çıkar` : `${product.name} azalt`}
              className="grid h-9 w-9 place-items-center"
            >
              {inCartSingle <= 1 ? <Trash2 aria-hidden="true" className="h-4 w-4" /> : <Minus aria-hidden="true" className="h-4 w-4" />}
            </button>
            <span aria-live="polite" className="min-w-[18px] text-center text-[15px] font-bold tabular-nums">
              {inCartSingle}
            </span>
            <button type="button" onClick={() => cart.setQty(product.slug, single.label, Math.min(99, inCartSingle + 1))} aria-label={`${product.name} artır`} className="grid h-9 w-9 place-items-center">
              <Plus aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col px-2.5 pb-2.5 pt-2">
        <Heading className="line-clamp-2 text-[15px] font-semibold leading-[1.25] text-ink-900">
          <Link
            href={`/urun/${product.slug}`}
            className="after:absolute after:inset-0 after:rounded-xl focus:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-forest-900"
          >
            {product.name}
          </Link>
        </Heading>
        {shown && <p className="mt-0.5 text-[13px] text-ink-600">{priced.length > 1 ? `${shown.label}’dan` : shown.label}</p>}
        {product.isSample && (
          <p className="mt-1">
            <SampleBadge />
          </p>
        )}
        <div className="mt-auto pt-1.5">
          <p className="min-w-0 leading-none">
            {onSale && (
              <s className="block text-[12.5px] font-medium text-sale">
                <span className="sr-only">Normal fiyat </span>
                {tl(onSale.regularTry!)}
              </s>
            )}
            {unavailable ? (
              <span className="text-[13px] font-semibold text-ink-600">Tükendi</span>
            ) : shown ? (
              <span className="mt-0.5 block font-display text-[18px] font-bold tabular-nums text-ink-900 min-[400px]:text-[19px]">{tl(shown.priceTry!)}</span>
            ) : (
              <span className="text-[13px] font-semibold text-forest-900">Fiyat sorun</span>
            )}
          </p>
        </div>
      </div>
      {!single && buyable.length > 1 && (
        <BottomSheet open={sizes} onClose={() => setSizes(false)} title={product.name}>
          <ul className="space-y-2">
            {buyable.map((v) => {
              const q = cart.items.find((i) => i.slug === product.slug && i.variant === v.label)?.qty ?? 0;
              return (
                <li key={v.label} className="flex items-center gap-3 rounded-xl border border-line bg-white p-3">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-semibold">{v.label}</span>
                    <span className="flex items-baseline gap-2">
                      <span className="font-display text-[18px] font-bold tabular-nums">{tl(v.priceTry!)}</span>
                      {v.regularTry != null && <s className="text-[13px] text-sale">{tl(v.regularTry)}</s>}
                    </span>
                  </span>
                  {q > 0 ? (
                    <span role="group" aria-label={`${product.name} ${v.label} adedi`} className="flex h-10 items-center rounded-full bg-gold-400 text-forest-950">
                      <button
                        type="button"
                        onClick={() => (q <= 1 ? cart.remove(product.slug, v.label) : cart.setQty(product.slug, v.label, q - 1))}
                        aria-label={`${v.label} azalt`}
                        className="grid h-10 w-10 place-items-center"
                      >
                        {q <= 1 ? <Trash2 aria-hidden="true" className="h-4 w-4" /> : <Minus aria-hidden="true" className="h-4 w-4" />}
                      </button>
                      <span className="min-w-[20px] text-center font-bold tabular-nums">{q}</span>
                      <button type="button" onClick={() => cart.setQty(product.slug, v.label, Math.min(99, q + 1))} aria-label={`${v.label} artır`} className="grid h-10 w-10 place-items-center">
                        <Plus aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => add(product, v.label, 1, { quiet: true })}
                      className="flex h-10 items-center gap-1 rounded-full bg-gold-400 px-4 text-[14px] font-bold text-forest-950 hover:bg-[#D3922C]"
                    >
                      <Plus aria-hidden="true" className="h-4 w-4" /> Ekle
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          <Link href="/sepet" className="btn-primary mt-3 w-full">
            Sepete git
          </Link>
        </BottomSheet>
      )}
    </article>
  );
}

export function ProductGrid({ products, className, priority = false }: { products: Product[]; className?: string; priority?: boolean }) {
  return (
    <ul className={cn("grid grid-cols-3 gap-2 sm:grid-cols-4 md:gap-3 lg:grid-cols-5 xl:grid-cols-6", className)}>
      {products.map((p, i) => (
        <li key={p.slug} className="min-w-0">
          <ProductCard product={p} priority={priority && i < 3} />
        </li>
      ))}
    </ul>
  );
}
