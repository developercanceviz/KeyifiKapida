"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { ProductGrid } from "@/components/product/ProductCard";
import { StatePanel } from "@/components/ui/StatePanel";
import type { Product } from "@/lib/catalog/types";
import { favoriteProductsAction } from "@/app/shop-actions";
import { useFavorites } from "./FavoritesProvider";

export function FavoritesView() {
  const fav = useFavorites();
  const [products, setProducts] = useState<Product[] | null>(null);
  const key = fav.slugs.join(",");

  useEffect(() => {
    if (!fav.ready) return;
    if (!fav.slugs.length) return setProducts([]);
    let live = true;
    favoriteProductsAction(fav.slugs).then((p) => live && setProducts(p));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fav.ready, key]);

  if (!fav.ready || products === null) return <p className="text-ink-600" role="status">Yükleniyor…</p>;

  if (!products.length) {
    return (
      <StatePanel icon={Heart} title="Henüz favoriniz yok" text="Beğendiğiniz ürünlerdeki kalp simgesine dokunarak buraya ekleyebilirsiniz.">
        <Link href="/urunler" className="btn-primary">
          Ürünleri Keşfet
        </Link>
      </StatePanel>
    );
  }

  return (
    <>
      <p className="mb-5 text-sm text-ink-600">{products.length} ürün · Favorileriniz bu cihazda saklanır.</p>
      <ProductGrid products={products} />
    </>
  );
}
