import { NextResponse } from "next/server";
import { getCategories, getProducts, smartSearch } from "@/lib/catalog";
import { normalizeTr } from "@/lib/utils";
import type { Product } from "@/lib/catalog";

export const dynamic = "force-dynamic";

function toItem(p: Product) {
  const prices = p.variants.filter((v) => v.available && typeof v.priceTry === "number").map((v) => v.priceTry as number);
  return {
    kind: "product" as const,
    label: p.name,
    href: `/urun/${p.slug}`,
    meta: p.categoryName,
    image: p.images[0]?.src ?? null,
    price: prices.length ? Math.min(...prices) : null,
    fromPrice: prices.length > 1 && new Set(prices).size > 1,
    unavailable: p.status === "unavailable",
  };
}

/**
 * Empty query → popular picks and categories (shown when the box is focused).
 * Otherwise → ranked categories + products, with a spelling correction when needed.
 */
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").slice(0, 80);
  const n = normalizeTr(q);
  const [cats, products] = await Promise.all([getCategories(), getProducts()]);
  const headers = { "Cache-Control": "public, max-age=60" };

  if (n.length < 2) {
    const popular = products.filter((p) => p.featured && p.status !== "unavailable").slice(0, 4);
    return NextResponse.json(
      {
        popular: popular.map(toItem),
        categories: cats.map((c) => ({ label: c.name, href: `/kategori/${c.slug}` })),
      },
      { headers },
    );
  }

  const { products: found, corrected } = smartSearch(products, q);
  const cn = normalizeTr(corrected ?? q);
  const categories = cats
    .filter((c) => normalizeTr(c.name).includes(cn) || cn.split(" ").some((t) => t.length >= 3 && normalizeTr(c.name).includes(t)))
    .slice(0, 3)
    .map((c) => ({ kind: "category" as const, label: c.name, href: `/kategori/${c.slug}`, meta: "Kategori" }));
  return NextResponse.json(
    { suggestions: [...categories, ...found.slice(0, 6).map(toItem)], total: found.length, corrected: corrected ?? null },
    { headers },
  );
}
