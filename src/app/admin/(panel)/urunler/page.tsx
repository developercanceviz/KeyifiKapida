import Link from "next/link";
import { Plus } from "lucide-react";
import { listCategoriesAdmin, listProducts } from "@/lib/admin/services";
import { ProductsTable } from "@/components/admin/ProductsTable";

export const metadata = { title: "Ürünler" };

export default async function ProductsPage({ searchParams }: { searchParams: { ornek?: string } }) {
  const [products, categories] = await Promise.all([listProducts(), listCategoriesAdmin()]);
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[28px] font-semibold text-forest-900">Ürünler</h1>
          <p className="mt-1 text-sm text-ink-600">Fiyat, gramaj, stok durumu ve görselleri buradan yönetin. Değişiklikler sitede hemen görünür.</p>
        </div>
        <Link href="/admin/urunler/yeni" className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-forest-900 px-4 text-sm font-semibold text-cream-50 hover:bg-forest-800">
          <Plus className="h-4 w-4" /> Yeni ürün
        </Link>
      </div>
      <ProductsTable products={products} categories={categories.map((c) => ({ slug: c.slug, name: c.name }))} initialSampleOnly={searchParams.ornek === "1"} />
    </>
  );
}
