import type { Metadata } from "next";
import { CatalogListing } from "@/components/catalog/CatalogListing";
import { getCategories, getProducts, parseCatalogQuery } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Tüm Ürünler",
  description: "Kuruyemiş, kahve, lokum, baharat, çikolata ve şekerleme çeşitlerini inceleyin; dilediğiniz ürünü WhatsApp’tan sorun.",
  alternates: { canonical: "/urunler" },
};

export default async function CatalogPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const [products, cats] = await Promise.all([getProducts(), getCategories()]);
  return (
    <CatalogListing
      title="Tüm Ürünler"
      products={products}
      categories={cats.map((c) => ({ slug: c.slug, name: c.name }))}
      initialQuery={parseCatalogQuery(searchParams, cats.map((c) => c.slug))}
    />
  );
}
