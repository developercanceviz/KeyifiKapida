import type { Metadata } from "next";
import { CatalogListing } from "@/components/catalog/CatalogListing";
import { PageHeader } from "@/components/ui/primitives";
import { getCategories, getProducts, parseCatalogQuery } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Tüm Ürünler",
  description: "Kuruyemiş, kahve, lokum, baharat, çikolata ve şekerleme çeşitlerini inceleyin; dilediğiniz ürünü WhatsApp’tan sorun.",
  alternates: { canonical: "/urunler" },
};

export default async function CatalogPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const [products, cats] = await Promise.all([getProducts(), getCategories()]);
  return (
    <>
      <PageHeader
        title="Tüm Ürünler"
        lead="Keyfinize eşlik edecek lezzetleri keşfedin."
        crumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "Tüm Ürünler" }]}
      />
      <CatalogListing
        products={products}
        categories={cats.map((c) => ({ slug: c.slug, name: c.name }))}
        initialQuery={parseCatalogQuery(searchParams, cats.map((c) => c.slug))}
      />
    </>
  );
}
