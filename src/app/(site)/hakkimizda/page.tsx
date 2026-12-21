import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, MapPin, Store } from "lucide-react";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { Ornament, PageHeader, SectionHeading, categoryIcons } from "@/components/ui/primitives";
import { getCategories } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { editorialImages } from "@/lib/editorial";

export const metadata: Metadata = {
  title: "Hakkımızda",
  description: "Keyf-i Kuruyemiş, Konya Karatay’da kuruyemiş, kahve, lokum, baharat, çikolata ve şekerleme sunar.",
  alternates: { canonical: "/hakkimizda" },
};

export default async function AboutPage() {
  const [cats, settings] = await Promise.all([getCategories(), getSettings()]);
  const { aboutStory, shopPhotos, address } = settings;
  return (
    <>
      <PageHeader
        title="Keyf-i Kuruyemiş’e hoş geldiniz"
        crumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "Hakkımızda" }]}
      />

      <section className="container-site section-y grid items-center gap-10 lg:grid-cols-2">
        <div>
          <h2 className="font-display text-[28px] text-forest-900 lg:text-[34px]">Mağazamız</h2>
          <Ornament className="mt-3" />
          <div className="mt-5 max-w-prose space-y-4">
            <p>
              Keyf-i Kuruyemiş; kuruyemiş, kahve, lokum, baharat, çikolata ve şekerleme çeşitlerini {address.district} / {address.city}’daki mağazasında bir araya getirir.
            </p>
            {aboutStory.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
            <p>Ürünleri mağazamızda yakından görebilir ya da dilediğiniz çeşit ve gramajı WhatsApp üzerinden sorabilirsiniz.</p>
          </div>
          <p className="mt-6 flex items-center gap-2 text-ink-600">
            <MapPin aria-hidden="true" className="h-5 w-5 text-gold-600" />
            {settings.shortAddress}
          </p>
          <Link href="/iletisim" className="btn-primary mt-6">
            İletişim ve Konum
          </Link>
        </div>
        <ImageSlot image={shopPhotos[0] ?? editorialImages.about} icon={Store} tone="forest" sizes="(max-width: 1024px) 100vw, 50vw" className="aspect-[4/3] w-full rounded-panel" />
      </section>

      {shopPhotos.length > 1 && (
        <section aria-label="Mağaza fotoğrafları" className="container-site pb-14">
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-3">
            {shopPhotos.slice(1).map((p) => (
              <li key={p.src}>
                <ImageSlot image={p} className="aspect-[4/3] w-full rounded-card" />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="paper border-t border-line">
        <div className="container-site section-y">
          <SectionHeading title="Lezzetlerimizi keşfedin" lead="Altı ürün grubumuzdaki çeşitleri inceleyin." />
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {cats.map((c) => {
              const Icon = categoryIcons[c.icon];
              return (
                <li key={c.slug}>
                  <Link href={`/kategori/${c.slug}`} className="flex min-h-[56px] items-center justify-between gap-2 rounded-card border border-line bg-white px-4 py-3 font-semibold text-forest-900 hover:border-forest-900">
                    <span className="flex items-center gap-2">
                      <Icon aria-hidden="true" className="h-5 w-5 text-gold-600" />
                      {c.name}
                    </span>
                    <ChevronRight aria-hidden="true" className="h-4 w-4 text-gold-600" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
}
