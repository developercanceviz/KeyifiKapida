import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { SearchBox } from "@/components/search/SearchBox";
import { ProductGrid } from "@/components/product/ProductCard";
import { PageHeader, categoryIcons } from "@/components/ui/primitives";
import { StatePanel } from "@/components/ui/StatePanel";
import { getCategories, getProducts, smartSearch } from "@/lib/catalog";
import { normalizeTr } from "@/lib/utils";
import { GENERIC_MESSAGE, whatsappUrl } from "@/lib/whatsapp";
import { getSettings } from "@/lib/settings";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";

export async function generateMetadata({ searchParams }: { searchParams: { q?: string } }): Promise<Metadata> {
  const q = typeof searchParams.q === "string" ? searchParams.q.trim() : "";
  // Search result pages are never indexed.
  return { title: q ? `“${q}” için arama sonuçları` : "Ürün Ara", robots: { index: false, follow: true } };
}

export default async function SearchPage({ searchParams }: { searchParams: { q?: string | string[] } }) {
  const q = (typeof searchParams.q === "string" ? searchParams.q : "").trim().slice(0, 80);
  const [products, cats, settings] = await Promise.all([getProducts(), getCategories(), getSettings()]);
  const { products: results, corrected } = q ? smartSearch(products, q) : { products: [], corrected: undefined };
  const shown = corrected ?? q;
  const catMatches = q ? cats.filter((c) => normalizeTr(c.name).includes(normalizeTr(shown))) : [];

  return (
    <>
      <PageHeader
        title={q ? `“${q}” için sonuçlar` : "Ürün Ara"}
        crumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "Arama" }]}
      />
      <div className="container-site py-8 lg:py-12">
        <SearchBox key={q} defaultValue={q} className="max-w-2xl" />

        {!q && (
          <div className="mt-8">
            <h2 className="text-sm font-semibold text-ink-600">Kategorilere göz atın</h2>
            <CategoryLinks cats={cats} />
          </div>
        )}

        {q && (
          <>
            <p aria-live="polite" className="mt-6 text-sm text-ink-600">
              {corrected && (
                <>
                  “{q}” için sonuç yok; <strong className="text-ink-900">“{corrected}”</strong> sonuçları gösteriliyor.{" "}
                </>
              )}
              <strong className="text-ink-900">{results.length}</strong> ürün bulundu
            </p>
            {catMatches.length > 0 && (
              <div className="mt-4">
                <h2 className="text-sm font-semibold text-ink-600">Eşleşen kategoriler</h2>
                <CategoryLinks cats={catMatches} />
              </div>
            )}
            {results.length > 0 ? (
              <div className="mt-6">
                <h2 className="sr-only">Ürünler</h2>
                <ProductGrid products={results} />
              </div>
            ) : (
              <StatePanel
                icon={SearchX}
                title="Sonuç bulunamadı"
                text={`“${q}” ile eşleşen ürün bulamadık. Yazımı kontrol edin, daha genel bir kelime deneyin veya bize sorun.`}
                role="status"
              >
                <Link href="/urunler" className="btn-primary">
                  Tüm Ürünleri Gör
                </Link>
                <a href={whatsappUrl(settings.whatsappNumber, GENERIC_MESSAGE)} target="_blank" rel="noopener noreferrer" className="btn-secondary">
                  <WhatsAppIcon className="h-5 w-5" />
                  WhatsApp’tan Sor
                </a>
              </StatePanel>
            )}
            {results.length === 0 && (
              <div className="mx-auto max-w-xl text-center">
                <h2 className="text-sm font-semibold text-ink-600">Kategorilere göz atın</h2>
                <CategoryLinks cats={cats} center />
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}

function CategoryLinks({ cats, center }: { cats: Awaited<ReturnType<typeof getCategories>>; center?: boolean }) {
  return (
    <ul className={`mt-3 flex flex-wrap gap-2 ${center ? "justify-center" : ""}`}>
      {cats.map((c) => {
        const Icon = categoryIcons[c.icon];
        return (
          <li key={c.slug}>
            <Link href={`/kategori/${c.slug}`} className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-semibold text-forest-900 hover:border-forest-900">
              <Icon aria-hidden="true" className="h-4 w-4 text-gold-600" />
              {c.name}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
