import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PackageOpen } from "lucide-react";
import { CatalogListing } from "@/components/catalog/CatalogListing";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { Breadcrumbs, Ornament, categoryIcons } from "@/components/ui/primitives";
import { StatePanel } from "@/components/ui/StatePanel";
import { getCategories, getCategory, getProducts, parseCatalogQuery } from "@/lib/catalog";
import { categoryMessage, whatsappUrl } from "@/lib/whatsapp";
import { getSettings } from "@/lib/settings";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";

export async function generateStaticParams() {
  return (await getCategories()).map((c) => ({ slug: c.slug }));
}
// New categories added in the admin render on demand.
export const dynamicParams = true;

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const cat = await getCategory(params.slug);
  if (!cat) return {};
  return {
    title: cat.name,
    description: `${cat.name}: ${cat.intro} Keyf-i Kuruyemiş, Karatay / Konya.`,
    alternates: { canonical: `/kategori/${cat.slug}` },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const cat = await getCategory(params.slug);
  if (!cat) notFound();
  const [products, settings] = await Promise.all([getProducts().then((all) => all.filter((p) => p.category === cat.slug)), getSettings()]);
  const Icon = categoryIcons[cat.icon];

  return (
    <>
      <section className="on-dark relative overflow-hidden bg-forest-950 text-cream-50">
        {cat.image && (
          <>
            <Image src={cat.image.src} alt="" fill priority sizes="100vw" className="object-cover object-center" />
            <div aria-hidden="true" className="absolute inset-0 bg-forest-950/75 md:bg-transparent md:bg-gradient-to-r md:from-forest-950 md:via-forest-950/80 md:to-forest-950/20" />
          </>
        )}
        <div className="container-site relative grid items-center gap-8 py-12 md:grid-cols-[1fr_auto] lg:py-20">
          <div>
            <Breadcrumbs
              tone="dark"
              items={[{ label: "Ana Sayfa", href: "/" }, { label: "Tüm Ürünler", href: "/urunler" }, { label: cat.name }]}
            />
            <h1 className="font-display text-[32px] font-medium text-white lg:text-[44px]">{cat.name}</h1>
            <Ornament tone="light" className="mt-3" />
            <p className="mt-4 max-w-prose text-cream-100/90">{cat.intro}</p>
          </div>
          {!cat.image && (
            <ImageSlot icon={Icon} tone="forest" sizes="320px" className="hidden aspect-[4/3] w-72 rounded-panel border border-gold-400/30 md:flex lg:w-80" />
          )}
        </div>
      </section>

      {products.length === 0 ? (
        <StatePanel
          icon={PackageOpen}
          title="Bu kategoride henüz ürün bulunmuyor"
          text="Ürünler eklendiğinde burada listelenecektir. Diğer kategorilerimizi inceleyebilir veya WhatsApp’tan bilgi alabilirsiniz."
        >
          <Link href="/urunler" className="btn-primary">
            Tüm Ürünleri Gör
          </Link>
          <a href={whatsappUrl(settings.whatsappNumber, categoryMessage(cat.name))} target="_blank" rel="noopener noreferrer" className="btn-secondary">
            <WhatsAppIcon className="h-5 w-5" />
            WhatsApp’tan Sor
          </a>
        </StatePanel>
      ) : (
        <CatalogListing
          products={products}
          initialQuery={parseCatalogQuery(searchParams, [cat.slug])}
          lockedCategory={cat.slug}
          searchLabel={`${cat.name} içinde ara`}
        />
      )}

      <section className="paper border-t border-line">
        <div className="container-site flex flex-col items-start gap-4 py-10 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-2xl text-forest-900">Aradığınız çeşidi bulamadınız mı?</h2>
            <p className="mt-1 text-ink-600">İstediğiniz {cat.name.toLocaleLowerCase("tr-TR")} çeşidi ve gramaj hakkında doğrudan mağazamıza sorabilirsiniz.</p>
          </div>
          <a href={whatsappUrl(settings.whatsappNumber, categoryMessage(cat.name))} target="_blank" rel="noopener noreferrer" className="btn-primary">
            <WhatsAppIcon className="h-6 w-6" />
            WhatsApp’tan Sor
          </a>
        </div>
      </section>
    </>
  );
}
