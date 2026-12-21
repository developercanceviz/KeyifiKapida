"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { categoryIcons } from "@/components/ui/primitives";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";
import { useCart } from "@/components/cart/CartProvider";
import { useSite } from "@/components/layout/SiteProvider";
import { useAddToCart } from "@/components/shop/useAddToCart";
import { Stepper } from "@/components/shop/CartDrawer";
import { formatTry } from "@/lib/catalog/query";
import { pricePerKg } from "@/lib/catalog/unit-price";
import type { Product, ProductVariant } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";
import { NotifyButton } from "./NotifyButton";
import { Stars } from "./Stars";

const orderable = (v: ProductVariant) => v.available && v.priceTry != null;
const tl0 = (n: number) => formatTry(n).replace(/,\d\d$/, "");

export function availabilityLabel(p: Product): string {
  if (p.status === "unavailable") return "Şu anda mevcut değil";
  const prices = p.variants.map((v) => v.priceTry).filter((n): n is number => typeof n === "number");
  if (prices.length && prices.length === p.variants.length) return `${formatTry(Math.min(...prices))}’den başlayan`;
  return "Fiyat için iletişime geçin";
}

/** Theme card: photo with + (or − n +), price and price per kg, name, stars, gram chips. */
export function ProductCard({ product: p, headingLevel = "h3" }: { product: Product; headingLevel?: "h2" | "h3" }) {
  const Heading = headingLevel;
  const site = useSite();
  const cart = useCart();
  const add = useAddToCart();
  const out = p.status === "unavailable" || !p.variants.some((v) => v.available);
  const [label, setLabel] = useState(() => (p.variants.find(orderable) ?? p.variants.find((v) => v.available) ?? p.variants[0])?.label ?? "");
  const v = p.variants.find((x) => x.label === label);
  const inCart = cart.items.find((i) => i.slug === p.slug && i.variant === label)?.qty ?? 0;
  const canAdd = site.orders.enabled && !out && !!v && orderable(v);
  const kg = v?.priceTry != null ? pricePerKg(v.label, v.priceTry) : null;

  return (
    <article className="relative flex h-full flex-col rounded-2xl border border-[#e6dcc4] bg-white p-2.5">
      <div className="relative">
        <Link href={`/urun/${p.slug}`} aria-label={`${p.name} ürün sayfası`} className="group block overflow-hidden rounded-xl">
          <ImageSlot
            image={p.images[0]}
            icon={categoryIcons[p.categoryIcon]}
            sizes="(max-width: 760px) 50vw, 240px"
            className={cn("aspect-square w-full transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:group-hover:scale-100", out && "opacity-55 grayscale")}
          />
          {(p.featured || out) && (
            <span className="absolute left-2 top-2 rounded-lg bg-forest-950 px-2 py-0.5 text-[13px] font-bold text-gold-200">{out ? "Tükendi" : "Çok satan"}</span>
          )}
        </Link>
        <FavoriteButton slug={p.slug} name={p.name} className="right-2 top-2 text-forest-800" />
        {canAdd &&
          (inCart ? (
            <div className="absolute bottom-2 right-2">
              <Stepper dark qty={inCart} name={p.name} onSet={(n) => (n < 1 ? cart.remove(p.slug, label) : cart.setQty(p.slug, label, n))} />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => add(p, label)}
              aria-label={`${p.name} ${label} sepete ekle`}
              className="absolute bottom-2 right-2 grid h-[46px] w-[46px] place-items-center rounded-xl bg-white text-forest-900 shadow-[0_2px_8px_#0004]"
            >
              <Plus aria-hidden="true" className="h-[22px] w-[22px]" strokeWidth={2.6} />
            </button>
          ))}
      </div>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
        {v?.priceTry != null ? (
          <>
            <strong className="text-[19px] text-ink-900">{formatTry(v.priceTry)}</strong>
            {kg != null && <small className="text-[13px] text-ink-600">kg {tl0(kg)}</small>}
          </>
        ) : (
          <span className="text-sm font-semibold text-ink-900">{availabilityLabel(p)}</span>
        )}
      </div>
      <Heading className="mb-0.5 mt-2 text-base font-bold leading-snug text-ink-900">
        <Link href={`/urun/${p.slug}`} className="hover:underline">
          {p.name}
        </Link>
      </Heading>
      <Stars rating={p.rating} />
      {out ? (
        <div className="mt-auto pt-2">
          <NotifyButton slug={p.slug} />
        </div>
      ) : (
        <div role="group" aria-label="Gramaj" className="mt-auto flex flex-wrap gap-1.5 pt-2">
          {p.variants.length > 1 ? (
            p.variants.map((x) => (
              <button
                key={x.label}
                type="button"
                disabled={!x.available}
                aria-pressed={x.label === label}
                onClick={() => setLabel(x.label)}
                className={cn(
                  "min-h-[40px] rounded-[9px] border px-2.5 text-sm font-bold",
                  x.label === label ? "border-forest-950 bg-forest-950 text-white" : "border-[#e6dcc4] bg-white text-ink-900",
                  !x.available && "line-through opacity-50",
                )}
              >
                {x.label}
              </button>
            ))
          ) : (
            <span className="self-center text-[13px] text-ink-600">{p.variants[0]?.label}</span>
          )}
        </div>
      )}
    </article>
  );
}

export function ProductGrid({ products, className }: { products: Product[]; className?: string }) {
  return (
    <ul className={cn("grid grid-cols-2 gap-x-2.5 gap-y-3.5 md:grid-cols-[repeat(auto-fill,minmax(190px,1fr))] md:gap-x-4 md:gap-y-[22px]", className)}>
      {products.map((p) => (
        <li key={p.slug}>
          <ProductCard product={p} />
        </li>
      ))}
    </ul>
  );
}
