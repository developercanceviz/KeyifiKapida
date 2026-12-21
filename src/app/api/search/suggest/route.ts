import { NextResponse } from "next/server";
import { getCategories, getProducts, matchesQuery } from "@/lib/catalog";
import { normalizeTr } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").slice(0, 80);
  const n = normalizeTr(q);
  if (n.length < 2) return NextResponse.json({ suggestions: [] });
  const [cats, products] = await Promise.all([getCategories(), getProducts()]);
  const suggestions = [
    ...cats
      .filter((c) => normalizeTr(c.name).includes(n))
      .slice(0, 3)
      .map((c) => ({ kind: "category", label: c.name, href: `/kategori/${c.slug}`, meta: "Kategori" })),
    ...products
      .filter((p) => matchesQuery(p, q))
      .slice(0, 6)
      .map((p) => ({ kind: "product", label: p.name, href: `/urun/${p.slug}`, meta: p.categoryName })),
  ];
  return NextResponse.json({ suggestions }, { headers: { "Cache-Control": "public, max-age=60" } });
}
