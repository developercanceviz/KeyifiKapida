"use client";

import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Star, Trash2, Gift } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import { useSite } from "@/components/layout/SiteProvider";
import { useAddToCart } from "@/components/shop/useAddToCart";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { SampleBadge, categoryIcons } from "@/components/ui/primitives";
import { formatTry } from "@/lib/catalog/query";
import { discountPercent } from "@/lib/catalog/pricing";
import type { Product } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";

export function availabilityLabel(p: Product): string {
  if (p.status === "unavailable") return "Şu anda mevcut değil";
  const prices = p.variants.map((v) => v.priceTry).filter((n): n is number => typeof n === "number");
  if (prices.length === p.variants.length && prices.length > 0) return `${formatTry(Math.min(...prices))}’den başlayan`;
  return "Fiyat için iletişime geçin";
}

/** Whole card is a single link (keyboard focus ring on the card). */
export function ProductCard({ product, headingLevel = "h3" }: { product: Product; headingLevel?: "h2" | "h3" }) {
  const Heading = headingLevel;
  const weights = product.variants.map((v) => v.label).join(" / ");
  const unavailable = product.status === "unavailable";
  const site = useSite();
  const cart = useCart();
  const add = useAddToCart();
  // Quick add uses the first gram option that has a price and is in stock.
  const quick = !unavailable && site.orders.enabled ? product.variants.find((v) => v.available && typeof v.priceTry === "number") : undefined;
  // Sale: the cheapest priced option, if it is discounted right now
  const cheapest = product.variants.filter((v) => typeof v.priceTry === "number").sort((a, b) => a.priceTry! - b.priceTry!)[0];
  const onSale = !unavailable && cheapest?.regularTry != null ? cheapest : undefined;
  const inCart = quick ? cart.items.find((i) => i.slug === product.slug && i.variant === quick.label)?.qty ?? 0 : 0;
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-card border border-line bg-white transition-[box-shadow,transform] hover:-translate-y-1 hover:shadow-card focus-within:shadow-card motion-reduce:hover:translate-y-0">
      <ImageSlot
        image={product.images[0]}
        icon={categoryIcons[product.categoryIcon]}
        className={cn("aspect-[4/5] w-full", unavailable && "opacity-60")}
      />
      {product.giftable && (
        <span className="pointer-events-none absolute left-2.5 top-2.5 z-[1] inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-forest-900 shadow-sm">
          <Gift aria-hidden="true" className="h-3.5 w-3.5 text-gold-600" /> Hediyelik
        </span>
      )}
      {onSale && (
        <span className={cn("pointer-events-none absolute left-2.5 z-[1] rounded-full bg-gold-400 px-2.5 py-1 text-xs font-bold text-forest-950 shadow-sm", product.giftable ? "top-11" : "top-2.5")}>
          %{discountPercent(onSale.priceTry!, onSale.regularTry!)} indirim
        </span>
      )}
      <FavoriteButton slug={product.slug} name={product.name} />
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <p className="flex flex-wrap items-center gap-2 text-xs font-medium text-gold-600">
          {product.categoryName}
          {product.isSample && <SampleBadge />}
        </p>
        <Heading className="text-[16px] font-semibold leading-snug text-forest-900">
          <Link href={`/urun/${product.slug}`} className="after:absolute after:inset-0 after:rounded-card focus:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-forest-900">
            {product.name}
          </Link>
        </Heading>
        {weights && <p className="text-sm text-ink-600">{weights}</p>}
        {product.rating && product.rating.count > 0 && (
          <p className="flex items-center gap-1 text-sm text-ink-600">
            <Star aria-hidden="true" className="h-4 w-4 fill-gold-400 text-gold-600" />
            <span className="font-semibold text-ink-900">{product.rating.avg.toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span> ({product.rating.count} yorum)
          </p>
        )}
        <p className={cn("mt-auto pt-2 text-sm font-medium", unavailable ? "text-error" : "text-ink-900")}>
          {onSale && (
            <s className="mr-1.5 font-normal text-ink-600">
              <span className="sr-only">Normal fiyat </span>
              {formatTry(onSale.regularTry!)}
            </s>
          )}
          {availabilityLabel(product)}
        </p>
        <div className="mt-2 flex min-h-[40px] items-center">
          {!quick ? (
            <span aria-hidden="true" className="inline-flex items-center gap-1 text-sm font-semibold text-forest-900">
              İncele <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          ) : inCart ? (
            <div role="group" aria-label={`${product.name} ${quick.label} adedi`} className="relative z-10 flex h-10 w-full items-center justify-between rounded-lg border border-forest-900 bg-white">
              <button type="button" onClick={() => (inCart <= 1 ? cart.remove(product.slug, quick.label) : cart.setQty(product.slug, quick.label, inCart - 1))} aria-label={`${product.name} azalt`} className="flex h-full w-10 items-center justify-center text-forest-900">
                {inCart <= 1 ? <Trash2 aria-hidden="true" className="h-4 w-4" /> : <Minus aria-hidden="true" className="h-4 w-4" />}
              </button>
              <span aria-live="polite" className="text-center text-sm font-bold tabular-nums text-forest-900">
                {inCart}<span className="hidden font-medium text-ink-600 sm:inline"> sepette</span>
              </span>
              <button type="button" onClick={() => cart.setQty(product.slug, quick.label, Math.min(99, inCart + 1))} aria-label={`${product.name} artır`} className="flex h-full w-10 items-center justify-center text-forest-900">
                <Plus aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => add(product, quick.label)}
              aria-label={`${product.name} ${quick.label} sepete ekle`}
              className="relative z-10 flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-forest-900 px-2 text-sm font-semibold text-white hover:bg-forest-800"
            >
              <ShoppingBag aria-hidden="true" className="h-4 w-4 shrink-0" />
              Sepete ekle
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products, className }: { products: Product[]; className?: string }) {
  return (
    <ul className={cn("grid grid-cols-2 gap-4 md:gap-5 lg:grid-cols-3 xl:grid-cols-4 xl:gap-6", className)}>
      {products.map((p) => (
        <li key={p.slug} className="min-w-0">
          <ProductCard product={p} />
        </li>
      ))}
    </ul>
  );
}
