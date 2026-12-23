import type { Metadata } from "next";
import { CollectionPage } from "@/components/catalog/CollectionPage";
import { getCategories, getProducts } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Çok Satanlar",
  description: "Keyfi Kapıda’nın en çok tercih edilen kuruyemiş, kahve, lokum ve baharatları.",
  alternates: { canonical: "/cok-satanlar" },
};

/** Products marked “Çok satan” in the admin. */
export default async function BestSellersPage() {
  const [all, cats] = await Promise.all([getProducts(), getCategories()]);
  const products = all.filter((p) => p.featured && p.status !== "unavailable");
  return (
    <CollectionPage
      title="Çok Satanlar"
      lead="Müşterilerimizin en çok tercih ettikleri."
      products={products}
      categories={cats}
      empty={{ title: "Henüz ürün seçilmedi", text: "Çok satan ürünler yakında burada olacak." }}
    />
  );
}
