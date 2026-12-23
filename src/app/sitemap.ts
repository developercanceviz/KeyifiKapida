// Adapted from ShopLamees sitemap: local catalog instead of Prisma, single tr locale.
import type { MetadataRoute } from "next";
import { getCategories, getProducts } from "@/lib/catalog";
import { getSiteUrl, isIndexable } from "@/lib/site";
import { getSettings } from "@/lib/settings";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  if (!siteUrl || !isIndexable()) return [];

  const [cats, products, settings] = await Promise.all([getCategories(), getProducts(), getSettings()]);
  const staticPaths = ["", "/urunler", "/firsatlar", "/cok-satanlar", "/taze-kavrulmus", "/hediye", "/kampanyalar", "/hakkimizda", "/iletisim", "/sikca-sorulan-sorular"];
  staticPaths.push(...settings.legalPages.map((p) => `/yasal/${p.slug}`));

  return [
    ...staticPaths.map((p) => ({ url: `${siteUrl}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 })),
    ...cats.map((c) => ({ url: `${siteUrl}/kategori/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...products
      .filter((p) => p.status !== "unavailable")
      .map((p) => ({ url: `${siteUrl}/urun/${p.slug}`, changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}
