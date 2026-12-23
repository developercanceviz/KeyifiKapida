import Image from "next/image";
import Link from "next/link";
import { PackageOpen } from "lucide-react";
import { CatalogListing } from "./CatalogListing";
import { StatePanel } from "@/components/ui/StatePanel";
import type { Category, Product } from "@/lib/catalog";

/**
 * Collection pages (Fırsatlar, Çok Satanlar, Taze Kavrulmuş): a small dark green
 * banner with the title, then the products with category chips to narrow them.
 */
export function CollectionPage({
  title,
  lead,
  tag,
  products,
  categories,
  empty,
}: {
  title: string;
  lead: string;
  tag?: string;
  products: Product[];
  categories: Category[];
  empty: { title: string; text: string };
}) {
  const used = new Set(products.map((p) => p.category));
  const chips = categories.filter((c) => used.has(c.slug)).map((c) => ({ slug: c.slug, name: c.name }));
  const photo = products.find((p) => p.images[0])?.images[0];
  return (
    <>
      <div className="container-site pt-3 lg:pt-6">
        <section className="on-dark relative isolate flex min-h-[124px] items-center overflow-hidden rounded-2xl bg-forest-950 text-white md:min-h-[170px]">
          {photo && (
            <div className="absolute inset-y-0 right-0 w-[52%]">
              <Image src={photo.src} alt="" fill priority sizes="(max-width: 768px) 52vw, 600px" className="object-cover" />
              <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-forest-950 to-transparent" />
            </div>
          )}
          <div className="relative z-[1] max-w-[62%] px-4 py-4 md:px-8">
            {tag && <span className="mb-1.5 inline-block rounded-md bg-gold-400 px-2 py-0.5 text-[12px] font-bold text-forest-950">{tag}</span>}
            <h1 className="font-display text-[24px] font-extrabold leading-tight tracking-[-0.01em] md:text-[34px]">{title}</h1>
            <p className="mt-1 text-[13.5px] leading-snug text-cream-100/85 md:text-[15px]">{lead}</p>
          </div>
        </section>
      </div>
      {products.length === 0 ? (
        <StatePanel icon={PackageOpen} title={empty.title} text={empty.text}>
          <Link href="/urunler" className="btn-primary">
            Tüm Ürünleri Gör
          </Link>
        </StatePanel>
      ) : (
        <CatalogListing products={products} categories={chips} categoryMode="chips" initialQuery={{}} />
      )}
    </>
  );
}
