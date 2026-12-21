"use client";

import Image from "next/image";
import Link from "next/link";
import { useSite } from "@/components/layout/SiteProvider";
import { useAddToCart } from "@/components/shop/useAddToCart";
import { formatTry } from "@/lib/catalog/query";
import type { Product } from "@/lib/catalog/types";

/** "Hazır keyif paketleri": one-price bundles added with a single tap. */
export function BundleCard({ product: p }: { product: Product }) {
  const site = useSite();
  const add = useAddToCart();
  const v = p.variants.find((x) => x.available && x.priceTry != null);
  return (
    <article className="flex flex-col overflow-hidden rounded-[18px] bg-forest-900 text-white">
      <Link href={`/urun/${p.slug}`} className="relative block h-[170px]">
        {p.images[0] && <Image src={p.images[0].src} alt="" fill sizes="(max-width: 760px) 100vw, 33vw" className="object-cover" />}
      </Link>
      <div className="flex flex-1 flex-col gap-1.5 px-4 pb-4 pt-3.5">
        <h3 className="font-display text-[23px]">
          <Link href={`/urun/${p.slug}`}>{p.name}</Link>
        </h3>
        <p className="flex-1 text-[15px] text-[#d5dfd9]">{p.summary}</p>
        {v && site.orders.enabled ? (
          <button type="button" onClick={() => add(p, v.label)} className="btn-gold min-h-[50px] font-extrabold">
            {formatTry(v.priceTry!)} · Sepete ekle
          </button>
        ) : (
          <Link href={`/urun/${p.slug}`} className="btn-gold min-h-[50px] font-extrabold">
            İncele
          </Link>
        )}
      </div>
    </article>
  );
}
