import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PackageOpen } from "lucide-react";
import { CatalogListing } from "@/components/catalog/CatalogListing";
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
    description: `${cat.name}: ${cat.intro} Keyfi Kapıda, Karatay / Konya.`,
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
  const [products, settings, cats] = await Promise.all([getProducts().then((all) => all.filter((p) => p.category === cat.slug)), getSettings(), getCategories()]);
  const nav = cats.map((c) => ({ slug: c.slug, name: c.name }));

  return (
    <>
      {products.length === 0 ? (
        <>
          <h1 className="sr-only">{cat.name}</h1>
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
        </>
      ) : (
        <CatalogListing products={products} initialQuery={parseCatalogQuery(searchParams, [cat.slug])} lockedCategory={cat.slug} categories={nav} title={cat.name} />
      )}

      {/* About the category + WhatsApp (kept for visitors and search engines) */}
      <section aria-labelledby="cat-about" className="paper border-t border-line">
        <div className="container-site flex flex-col items-start gap-4 py-8 md:flex-row md:items-center md:justify-between">
          <div className="max-w-prose">
            <h2 id="cat-about" className="font-display text-[19px] font-bold text-ink-900">
              {cat.name} hakkında
            </h2>
            <p className="mt-1 text-[15px] text-ink-600">{cat.intro}</p>
            <p className="mt-2 text-[15px] text-ink-600">Aradığınız çeşidi bulamadınız mı? İstediğiniz {cat.name.toLocaleLowerCase("tr-TR")} çeşidini ve gramajı mağazamıza sorabilirsiniz.</p>
          </div>
          <a href={whatsappUrl(settings.whatsappNumber, categoryMessage(cat.name))} target="_blank" rel="noopener noreferrer" className="btn-primary shrink-0">
            <WhatsAppIcon className="h-6 w-6" />
            WhatsApp’tan Sor
          </a>
        </div>
      </section>
    </>
  );
}
