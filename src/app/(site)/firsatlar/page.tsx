import type { Metadata } from "next";
import { CollectionPage } from "@/components/catalog/CollectionPage";
import { getCategories, getProducts } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Fırsatlar",
  description: "Keyfi Kapıda’da şu an indirimde olan kuruyemiş, kahve, lokum ve baharatlar.",
  alternates: { canonical: "/firsatlar" },
};

/** Products with a sale running now (admin → Ürünler → gramaj → indirimli fiyat). */
export default async function DealsPage() {
  const [all, cats] = await Promise.all([getProducts(), getCategories()]);
  const products = all.filter((p) => p.status !== "unavailable" && p.variants.some((v) => v.regularTry != null && v.priceTry != null));
  return (
    <CollectionPage
      title="Fırsatlar"
      lead="Şu an indirimde olan ürünler."
      tag="İndirimdekiler"
      products={products}
      categories={cats}
      empty={{ title: "Şu an indirimli ürün yok", text: "Yeni fırsatlar eklendiğinde burada göreceksiniz. Bu arada tüm ürünlerimize göz atabilirsiniz." }}
    />
  );
}
