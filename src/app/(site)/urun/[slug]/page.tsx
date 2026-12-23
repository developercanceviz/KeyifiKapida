import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronDown, Gift, Info, PackageX, Star } from "lucide-react";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductPurchase } from "@/components/product/ProductPurchase";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";
import { ShareButton } from "@/components/product/ShareButton";
import { ProductGrid } from "@/components/product/ProductCard";
import { Breadcrumbs, SampleBadge } from "@/components/ui/primitives";
import { StatePanel } from "@/components/ui/StatePanel";
import { getCategory, getProduct, getProducts, getRelatedProducts } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { productMessage, whatsappUrl } from "@/lib/whatsapp";
import { getSiteUrl } from "@/lib/site";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { ProductReviews } from "@/components/product/ProductReviews";
import { NotifyButton } from "@/components/product/NotifyButton";
import { productReviews } from "@/lib/reviews/service";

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
    // Link previews (WhatsApp, Instagram…) show the product photo.
    ...(p.images[0] && getSiteUrl()
      ? {
          openGraph: {
            type: "website",
            title: `${p.name} | Keyfi Kapıda`,
            description: p.summary,
            url: `/urun/${p.slug}`,
            images: [{ url: `/og/urun/${p.slug}`, width: 1200, height: 630, alt: p.images[0].alt, type: "image/jpeg" }],
          },
          twitter: { card: "summary_large_image", images: [`/og/urun/${p.slug}`] },
        }
      : {}),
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

  if (product.status === "unavailable") {
    return (
      <div className="container-site py-8">
        <Breadcrumbs items={crumbs} />
        <StatePanel as="h1" icon={PackageX} title={product.name} text="Bu ürün şu anda satışta değil. Benzer çeşitleri inceleyebilir ya da bilgi almak için WhatsApp’tan sorabilirsiniz.">
          <Link href={`/kategori/${cat.slug}`} className="btn-primary">
            Benzer Ürünleri Gör
          </Link>
          <a href={whatsappUrl(settings.whatsappNumber, productMessage(product.name))} target="_blank" rel="noopener noreferrer" className="btn-secondary">
            <WhatsAppIcon className="h-5 w-5" />
            WhatsApp’tan Sor
          </a>
          <div className="w-full max-w-sm">
            <NotifyButton slug={product.slug} />
          </div>
        </StatePanel>
      </div>
    );
  }

  const rating = reviews.length ? reviews.reduce((t, r) => t + r.rating, 0) / reviews.length : 0;
  const row = "group rounded-xl border border-line bg-white [&_summary::-webkit-details-marker]:hidden";
  const sum = "flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-3 px-4 text-[17px] font-bold text-ink-900";

  return (
    <div className="pb-28 lg:pb-0">
      {breadcrumbLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />}
      <div className="container-site py-3 lg:py-8">
        <div className="hidden md:block">
          <Breadcrumbs items={crumbs} />
        </div>
        <div className="grid grid-cols-1 gap-4 md:mt-4 md:grid-cols-2 md:gap-8 lg:gap-14">
          <ProductGallery items={product.media ?? product.images.map((i) => ({ type: "image" as const, ...i }))} productName={product.name} icon={cat.icon} />

          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 text-[13px] font-semibold text-gold-600">
              <Link href={`/kategori/${cat.slug}`} className="underline-offset-4 hover:underline">
                {cat.name}
              </Link>
              {product.giftable && (
                <Link href="/hediye" className="inline-flex items-center gap-1 rounded-md bg-gold-200 px-2 py-0.5 text-xs font-bold text-forest-950 hover:bg-gold-200/80">
                  <Gift aria-hidden="true" className="h-3.5 w-3.5" /> Hediyelik
                </Link>
              )}
              {product.isSample && <SampleBadge />}
            </p>
            <div className="mt-1 flex items-start justify-between gap-3">
              <h1 className="font-display text-[25px] font-extrabold leading-tight tracking-[-0.01em] text-ink-900 sm:text-[30px] lg:text-[38px]">{product.name}</h1>
              <div className="mt-0.5 flex shrink-0 gap-2">
                <ShareButton name={product.name} />
                <FavoriteButton slug={product.slug} name={product.name} className="static shrink-0 border border-line" />
              </div>
            </div>
            {reviews.length > 0 && (
              <a href="#yorumlar" className="mt-1 inline-flex items-center gap-1 text-[14px] text-ink-600">
                <Star aria-hidden="true" className="h-4 w-4 fill-gold-400 text-gold-600" />
                <b className="text-ink-900">{rating.toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</b> ({reviews.length} yorum)
              </a>
            )}

            <ProductPurchase product={product} />

            {product.summary && <p className="mt-5 text-[15px] leading-relaxed text-ink-600">{product.summary}</p>}

            {/* Details as fold-out rows */}
            <div className="mt-5 space-y-2">
              <details className={row}>
                <summary className={sum}>
                  İçindekiler ve alerjen
                  <ChevronDown aria-hidden="true" className="h-5 w-5 text-ink-600 transition-transform group-open:rotate-180" />
                </summary>
                <div className="border-t border-line px-4 py-3 text-[14px]">
                  {product.ingredients || product.allergens ? (
                    <dl className="space-y-2">
                      {product.ingredients && (
                        <div>
                          <dt className="font-semibold text-ink-900">İçindekiler</dt>
                          <dd className="text-ink-600">{product.ingredients}</dd>
                        </div>
                      )}
                      {product.allergens && (
                        <div>
                          <dt className="font-semibold text-ink-900">Alerjen uyarısı</dt>
                          <dd className="text-ink-600">{product.allergens}</dd>
                        </div>
                      )}
                    </dl>
                  ) : (
                    <p className="flex items-start gap-2 text-ink-600">
                      <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
                      Bu ürünün içerik ve alerjen bilgisi henüz eklenmedi. Alerjiniz varsa lütfen satın almadan önce WhatsApp’tan sorun.
                    </p>
                  )}
                </div>
              </details>
              {product.storage && (
                <details className={row}>
                  <summary className={sum}>
                    Saklama
                    <ChevronDown aria-hidden="true" className="h-5 w-5 text-ink-600 transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="border-t border-line px-4 py-3 text-[14px] text-ink-600">{product.storage}</p>
                </details>
              )}
              <details id="yorumlar" className={row}>
                <summary className={sum}>
                  Yorumlar{reviews.length > 0 ? ` (${reviews.length})` : ""}
                  <ChevronDown aria-hidden="true" className="h-5 w-5 text-ink-600 transition-transform group-open:rotate-180" />
                </summary>
                <div className="border-t border-line px-4 pb-3">
                  <ProductReviews reviews={reviews} bare />
                </div>
              </details>
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related-title" className="container-site pb-10 pt-4">
          <div className="bar-title on-dark">
            <h2 id="related-title" className="font-display text-[19px] font-extrabold text-white sm:text-[22px]">
              Bunlar da ilginizi çekebilir
            </h2>
          </div>
          <ProductGrid products={related} className="mt-2.5" />
        </section>
      )}
    </div>
  );
}
