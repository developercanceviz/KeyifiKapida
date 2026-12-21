import type { MetadataRoute } from "next";
import { getSiteUrl, isIndexable } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  if (!isIndexable() || !siteUrl) {
    // Pre-launch: sample catalog must not be indexed.
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/arama", "/admin", "/api/", "/sepet", "/siparis", "/hesabim", "/giris", "/kayit", "/sifremi-unuttum", "/sifre-sifirla"] },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
