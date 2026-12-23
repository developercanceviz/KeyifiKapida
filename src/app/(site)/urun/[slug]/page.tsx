import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Gift, Info, PackageX } from "lucide-react";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductPurchase } from "@/components/product/ProductPurchase";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";
import { ShareButton } from "@/components/product/ShareButton";
import { ProductGrid } from "@/components/product/ProductCard";
import { Breadcrumbs, Ornament, SampleBadge, SectionHeading } from "@/components/ui/primitives";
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

  return (
    <div className="pb-24 md:pb-0">
      {breadcrumbLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />}
      <div className="container-site py-6 lg:py-10">
        <Breadcrumbs items={crumbs} />
        <div className="mt-3 grid grid-cols-1 gap-5 md:mt-4 md:grid-cols-2 md:gap-8 lg:gap-14">
          <ProductGallery items={product.media ?? product.images.map((i) => ({ type: "image" as const, ...i }))} productName={product.name} icon={cat.icon} />

          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-gold-600">
              <Link href={`/kategori/${cat.slug}`} className="underline-offset-4 hover:underline">
                {cat.name}
              </Link>
              {product.giftable && (
                <Link href="/hediye" className="inline-flex items-center gap-1 rounded-full bg-gold-200/70 px-2.5 py-0.5 text-xs font-semibold text-forest-900 hover:bg-gold-200">
                  <Gift aria-hidden="true" className="h-3.5 w-3.5 text-gold-600" /> Hediyelik
                </Link>
              )}
              {product.isSample && <SampleBadge />}
            </p>
            <div className="mt-2 flex items-start justify-between gap-3">
              <h1 className="font-display text-[28px] font-medium leading-tight text-forest-900 sm:text-[32px] lg:text-[44px]">{product.name}</h1>
              <div className="mt-1 flex shrink-0 gap-2">
                <ShareButton name={product.name} />
                <FavoriteButton slug={product.slug} name={product.name} className="static shrink-0 border border-line" />
              </div>
            </div>
            <Ornament className="mt-3" />
            <p className="mt-4 text-ink-900">{product.summary}</p>

            <ProductPurchase product={product} />

            <section aria-labelledby="details-title" className="mt-8 rounded-card border border-line bg-white p-5">
              <h2 id="details-title" className="font-display text-xl text-forest-900">
                İçindekiler ve alerjen bilgisi
              </h2>
              {product.ingredients || product.allergens || product.storage ? (
                <dl className="mt-3 space-y-3 text-sm">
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
                  {product.storage && (
                    <div>
                      <dt className="font-semibold text-ink-900">Saklama koşulları</dt>
                      <dd className="text-ink-600">{product.storage}</dd>
                    </div>
                  )}
                </dl>
              ) : (
                <p className="mt-3 flex items-start gap-2 text-sm text-ink-600">
                  <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
                  Bu ürünün içerik ve alerjen bilgisi henüz eklenmedi. Alerjiniz varsa lütfen satın almadan önce WhatsApp’tan sorun.
                </p>
              )}
            </section>

            <ProductReviews reviews={reviews} />
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related-title" className="paper border-t border-line">
          <div className="container-site section-y">
            <SectionHeading id="related-title" title="Bunlar da ilginizi çekebilir" />
            <ProductGrid products={related} />
          </div>
        </section>
      )}
    </div>
  );
}
