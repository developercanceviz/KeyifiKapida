import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Info } from "lucide-react";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductPurchase } from "@/components/product/ProductPurchase";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";
import { ProductGrid } from "@/components/product/ProductCard";
import { Breadcrumbs, SampleBadge } from "@/components/ui/primitives";
import { ProductReviews } from "@/components/product/ProductReviews";
import { Stars } from "@/components/product/Stars";
import { productReviews } from "@/lib/reviews/service";
import { getCategory, getProduct, getProducts, getRelatedProducts } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { getSiteUrl } from "@/lib/site";

export async function generateStaticParams() {
  return (await getProducts()).map((p) => ({ slug: p.slug }));
}
// New products added in the admin render on demand.
export const dynamicParams = true;

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await getProduct(params.slug);
  if (!p) return {};
  return {
    title: p.name,
    description: `${p.name} — ${p.summary}`,
    alternates: { canonical: `/urun/${p.slug}` },
  };
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const product = await getProduct(params.slug);
  if (!product) notFound();
  const [cat, related, settings, reviews] = await Promise.all([getCategory(product.category), getRelatedProducts(product), getSettings(), productReviews(product.id)]);
  if (!cat) notFound();
  const crumbs = [
    { label: "Ana Sayfa", href: "/" },
    { label: cat.name, href: `/kategori/${cat.slug}` },
    { label: product.name },
  ];

  const siteUrl = getSiteUrl();
  const breadcrumbLd = siteUrl
    ? {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map((c, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: c.label,
          item: c.href ? `${siteUrl}${c.href === "/" ? "" : c.href}` : `${siteUrl}/urun/${product.slug}`,
        })),
      }
    : null;

  return (
    <div>
      {breadcrumbLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />}
      <div className="container-site py-6 lg:py-10">
        <Breadcrumbs items={crumbs} />
        <div className="mt-4 grid gap-8 md:grid-cols-2 lg:gap-14">
          <ProductGallery images={product.images} productName={product.name} icon={cat.icon} />

          <div>
            <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-gold-600">
              <Link href={`/kategori/${cat.slug}`} className="underline-offset-4 hover:underline">
                {cat.name}
              </Link>
              {product.isSample && <SampleBadge />}
            </p>
            <div className="mt-2 flex items-start justify-between gap-3">
              <h1 className="font-display text-[30px] font-bold leading-tight text-forest-900 lg:text-[40px]">{product.name}</h1>
              <FavoriteButton slug={product.slug} name={product.name} className="static mt-1 shrink-0 border border-line" />
            </div>
            <Stars rating={product.rating} className="mt-1" />
            <p className="mt-3 text-ink-900">{product.summary}</p>

            <ProductPurchase product={product} />

            <details className="mt-6 border-t border-[#e6dcc4]" open>
              <summary className="min-h-[44px] cursor-pointer py-3 font-bold">İçindekiler ve alerjen</summary>
              {product.ingredients || product.allergens ? (
                <dl className="space-y-2 pb-3 text-[15px]">
                  {product.ingredients && (
                    <div>
                      <dt className="font-semibold">İçindekiler</dt>
                      <dd className="text-ink-600">{product.ingredients}</dd>
                    </div>
                  )}
                  {product.allergens && (
                    <div>
                      <dt className="font-semibold">Alerjen uyarısı</dt>
                      <dd className="text-ink-600">{product.allergens}</dd>
                    </div>
                  )}
                </dl>
              ) : (
                <p className="flex items-start gap-2 pb-3 text-[15px] text-ink-600">
                  <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
                  Bu ürünün içerik ve alerjen bilgisi henüz eklenmedi. Alerjiniz varsa lütfen satın almadan önce WhatsApp’tan sorun.
                </p>
              )}
            </details>
            <details className="border-y border-[#e6dcc4]">
              <summary className="min-h-[44px] cursor-pointer py-3 font-bold">Saklama ve teslimat</summary>
              <div className="space-y-2 pb-3 text-[15px] text-ink-600">
                {product.storage && <p>{product.storage}</p>}
                <p>Siparişiniz {settings.shortAddress} adresindeki mağazamızdan hazırlanır ve seçtiğiniz saat aralığında kapınıza gelir. Ödemeyi kapıda nakit veya kartla yaparsınız.</p>
              </div>
            </details>
            <ProductReviews reviews={reviews} />
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related-title" className="border-t border-line bg-cream-100">
          <div className="container-site py-8 md:py-12">
            <h2 id="related-title" className="mb-4 font-display text-[28px] text-forest-900 md:text-[34px]">
              Bunlar da ilginizi çekebilir
            </h2>
            <ProductGrid products={related} />
          </div>
        </section>
      )}
    </div>
  );
}
