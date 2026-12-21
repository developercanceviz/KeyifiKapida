import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronRight, Coffee, Dessert, Instagram, MapPin, Nut, Store } from "lucide-react";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { Ornament, SectionHeading, categoryIcons } from "@/components/ui/primitives";
import { ProductGrid } from "@/components/product/ProductCard";
import { getCategories, getFeaturedProducts } from "@/lib/catalog";
import { getFaqGroups, getSettings } from "@/lib/settings";
import { GENERIC_MESSAGE, whatsappUrl } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";


export default async function HomePage() {
  const [cats, featured, settings, faq] = await Promise.all([getCategories(), getFeaturedProducts(4), getSettings(), getFaqGroups(false)]);
  const faqTeaser = faq.flatMap((g) => g.items).slice(0, 3);
  const heroImage = settings.hero.image;
  const shopPhotos = settings.shopPhotos;
  const wa = (m: string) => whatsappUrl(settings.whatsappNumber, m);

  return (
    <>
      {/* Hero — Option 4: dark forest field, gold arcs, text-safe copy area */}
      <section aria-labelledby="hero-title" className="on-dark relative overflow-hidden bg-forest-900 text-cream-50">
        {heroImage && (
          <>
            <Image src={heroImage.src} alt={heroImage.alt} fill priority sizes="100vw" quality={80} className="object-cover object-[72%_center]" />
            {/* Text-safe overlay: solid tint on small screens, left-side gradient on desktop */}
            <div aria-hidden="true" className="absolute inset-0 bg-forest-950/75 lg:hidden" />
            <div aria-hidden="true" className="absolute inset-0 hidden bg-gradient-to-r from-forest-950/95 via-forest-950/55 to-transparent lg:block" />
          </>
        )}
        {!heroImage && <HeroDecoration />}
        {heroImage && <HeroArcs />}
        <div className="container-site relative grid min-h-[460px] items-center py-14 lg:min-h-[480px] lg:grid-cols-2 lg:py-16">
          <div className="max-w-xl">
            <h1 id="hero-title" className="font-display text-[44px] font-medium leading-[1.08] text-cream-50 sm:text-[56px] lg:text-[64px]">
              {settings.hero.headline}
            </h1>
            <Ornament tone="light" wide className="mt-4" />
            <p className="mt-5 max-w-md text-[17px] leading-relaxed text-cream-100/90">
              {settings.hero.subtitle}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:gap-5">
              <Link href="/urunler" className="btn-gold min-h-[48px] px-7 text-[16px] font-bold">
                Ürünleri Keşfet
              </Link>
              <a href={wa(GENERIC_MESSAGE)} target="_blank" rel="noopener noreferrer" className="btn min-h-[48px] border border-gold-200/80 px-6 text-[16px] font-bold text-cream-50 hover:bg-white/10">
                <WhatsAppIcon className="h-6 w-6" />
                WhatsApp’tan Sipariş
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Six categories immediately below the hero */}
      <section aria-labelledby="cats-title" className="paper border-b border-line">
        <div className="container-site py-10 lg:py-14">
          <h2 id="cats-title" className="sr-only">
            Kategoriler
          </h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-6">
            {cats.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/kategori/${c.slug}`}
                  className="group relative block overflow-hidden rounded-card border border-gold-400/30 shadow-sm transition-shadow hover:shadow-card"
                >
                  <ImageSlot image={c.image} icon={categoryIcons[c.icon]} tone="forest" sizes="(max-width: 640px) 50vw, (max-width: 1280px) 33vw, 220px" className="aspect-[4/3] w-full transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:group-hover:scale-100" />
                  <span className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-forest-950/95 via-forest-950/70 to-transparent px-4 pb-3 pt-8">
                    <span className="font-display text-[19px] text-white">{c.name}</span>
                    <ChevronRight aria-hidden="true" className="h-5 w-5 text-gold-200 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Featured products */}
      <section aria-labelledby="featured-title" className="section-y">
        <div className="container-site">
          <SectionHeading id="featured-title" title="Öne Çıkan Ürünler" lead="Güncel fiyat ve stok bilgisi WhatsApp üzerinden teyit edilir." />
          <ProductGrid products={featured} />
          <div className="mt-10 text-center">
            <Link href="/urunler" className="btn-secondary">
              Tüm Ürünleri Gör
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Konya shop story + location */}
      <section aria-labelledby="story-title" className="border-y border-line bg-cream-100">
        {/* Image column appears only with a real shop photo — never a styled still life here. */}
        <div className={shopPhotos[0] ? "grid lg:grid-cols-2" : undefined}>
          {shopPhotos[0] && (
            <ImageSlot image={shopPhotos[0]} icon={Store} tone="forest" sizes="(max-width: 1024px) 100vw, 50vw" className="aspect-[16/10] w-full lg:aspect-auto lg:min-h-[420px]" />
          )}
          <div className="paper flex items-center">
            <div className={shopPhotos[0] ? "w-full px-5 py-12 md:px-12 lg:px-16 lg:py-16" : "container-site py-12 lg:py-16"}>
              <h2 id="story-title" className="font-display text-[28px] font-medium text-forest-900 lg:text-[34px]">
                Mağazamızda da sizi bekliyoruz
              </h2>
              <Ornament className="mt-3" />
              <p className="mt-5 max-w-prose text-ink-900">
                Keyf-i Kuruyemiş; kuruyemiş, kahve, lokum, baharat, çikolata ve şekerleme çeşitlerini Konya Karatay’daki mağazasında bir araya getirir. Ürünleri yerinde görebilir ya da WhatsApp üzerinden doğrudan sorabilirsiniz.
              </p>
              <div className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-8">
                <p className="flex items-start gap-3">
                  <MapPin aria-hidden="true" className="mt-0.5 h-6 w-6 shrink-0 text-forest-900" />
                  <span>
                    <span className="block font-semibold text-forest-900">Mağaza Adresi</span>
                    <span className="text-ink-600">{settings.shortAddress}</span>
                  </span>
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link href="/iletisim" className="btn-secondary">
                    İletişim ve Konum
                  </Link>
                  <Link href="/hakkimizda" className="btn min-h-[44px] px-2 text-forest-900 underline underline-offset-4">
                    Hakkımızda
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* WhatsApp band */}
      <section aria-labelledby="wa-title" className="on-dark bg-forest-950 text-cream-50">
        <div className="container-site flex flex-col items-start gap-6 py-12 md:flex-row md:items-center md:justify-between lg:py-14">
          <div>
            <h2 id="wa-title" className="font-display text-[26px] text-white lg:text-[30px]">
              WhatsApp ile kolayca sorun
            </h2>
            <p className="mt-2 max-w-xl text-cream-100/85">
              İlgilendiğiniz ürünü ve gramajı yazın; güncel stok, fiyat ve teslimat bilgisini mağazamız sizinle paylaşsın.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={wa(GENERIC_MESSAGE)} target="_blank" rel="noopener noreferrer" className="btn-gold px-6">
              <WhatsAppIcon className="h-6 w-6" />
              WhatsApp’tan Yaz
            </a>
            <a href={settings.instagram.url} target="_blank" rel="noopener noreferrer" className="btn-outline-light">
              <Instagram aria-hidden="true" className="h-5 w-5 text-gold-200" />
              Instagram
            </a>
          </div>
        </div>
      </section>

      {/* FAQ teaser */}
      {faqTeaser.length > 0 && (
        <section aria-labelledby="faq-teaser" className="section-y">
          <div className="container-site max-w-4xl">
            <SectionHeading id="faq-teaser" title="Sıkça Sorulan Sorular" />
            <ul className="divide-y divide-line rounded-card border border-line bg-white">
              {faqTeaser.map((f) => (
                <li key={f.q} className="p-5">
                  <h3 className="font-semibold text-forest-900">{f.q}</h3>
                  <p className="mt-1.5 text-ink-600">{f.a}</p>
                </li>
              ))}
            </ul>
            <div className="mt-6 text-center">
              <Link href="/sikca-sorulan-sorular" className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-forest-900 underline underline-offset-4">
                Tüm sorular
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      )}
    </>
  );
}

/** Thin gold arcs sweeping over the hero photo, as in the reference concept. */
function HeroArcs() {
  // Concentric arcs centred behind the cup, partially crossing the photo.
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block" viewBox="0 0 1440 480" preserveAspectRatio="xMidYMid slice" fill="none">
      <circle cx="1400" cy="320" r="610" stroke="#E2BE63" strokeOpacity=".8" strokeWidth="1.5" />
      <circle cx="1400" cy="320" r="560" stroke="#E2BE63" strokeOpacity=".6" strokeWidth="1.2" />
      <circle cx="1400" cy="320" r="510" stroke="#E2BE63" strokeOpacity=".45" strokeWidth="1" />
    </svg>
  );
}

/** Decorative hero art (no food imagery) used until a licensed hero photo is supplied. */
function HeroDecoration() {
  const medallions = [
    { Icon: Coffee, cls: "right-[30%] top-[18%] h-32 w-32 xl:h-36 xl:w-36" },
    { Icon: Nut, cls: "right-[8%] top-[34%] h-40 w-40 xl:h-44 xl:w-44" },
    { Icon: Dessert, cls: "right-[24%] bottom-[12%] h-28 w-28 xl:h-32 xl:w-32" },
  ];
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <div className="absolute inset-0 bg-[radial-gradient(90%_120%_at_85%_40%,#1B4A3A_0%,#10372E_40%,#071F1A_100%)]" />
      <svg className="absolute -right-24 top-1/2 h-[140%] -translate-y-1/2 opacity-70" viewBox="0 0 600 600" fill="none">
        {[280, 240, 200, 150].map((r, i) => (
          <circle key={r} cx="300" cy="300" r={r} stroke="#D8AE4A" strokeOpacity={0.18 + i * 0.07} strokeWidth="1" />
        ))}
      </svg>
      <div className="hidden lg:block">
        {medallions.map(({ Icon, cls }, i) => (
          <span key={i} className={`absolute flex items-center justify-center rounded-full border border-gold-400/40 bg-forest-950/40 ${cls}`}>
            <span className="absolute inset-2 rounded-full border border-gold-400/20" />
            <Icon strokeWidth={1} className="h-[40%] w-[40%] text-gold-400/80" />
          </span>
        ))}
      </div>
    </div>
  );
}
