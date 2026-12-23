import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgePercent, Bean, CalendarDays, ChevronRight, Coffee, Dessert, Flame, Gift, Instagram, LayoutGrid, MapPin, MessageCircle, Nut, PackageCheck, PackageOpen, RefreshCw, Search, Store, Tag } from "lucide-react";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { Ornament, SectionHeading, categoryIcons } from "@/components/ui/primitives";
import { ProductGrid } from "@/components/product/ProductCard";
import { getCategories, getFeaturedProducts, getHomeCategorySections, getProducts, type Product } from "@/lib/catalog";
import { isBundle } from "@/lib/catalog/types";
import { getActiveCampaigns, getFaqGroups, getSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";
import { GENERIC_MESSAGE, whatsappUrl } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { HeroSlider } from "@/components/home/HeroSlider";
import { BannerSlider, DealBanner, type DealView } from "@/components/home/DealCards";
import { discountPercent, saleDateLabel } from "@/lib/catalog/pricing";


export default async function HomePage() {
  const [cats, featured, sections, campaigns, settings, faq, all] = await Promise.all([
    getCategories(),
    getFeaturedProducts(4),
    getHomeCategorySections(3),
    getActiveCampaigns(),
    getSettings(),
    getFaqGroups(false),
    getProducts(),
  ]);
  // Gift banner pictures: products marked “Hediyelik”, else the ready-made bundles.
  const withImage = all.filter((p) => p.status !== "unavailable" && p.images[0]);
  const giftPics = (withImage.some((p) => p.giftable) ? withImage.filter((p) => p.giftable) : withImage.filter(isBundle)).slice(0, 3);
  // Deal cards (admin → Mağaza Bilgileri → Ana sayfa → Fırsat kartları): price and discount from the product.
  const bySlug = new Map(all.map((p) => [p.slug, p]));
  const deals: DealView[] = settings.dealCards.flatMap((d) => {
    const p = bySlug.get(d.product);
    if (!p || p.status === "unavailable") return [];
    const v = p.variants.find((x) => x.label === d.variant) ?? p.variants.find((x) => x.available && x.priceTry != null);
    if (!v || !v.available || v.priceTry == null) return [];
    return [
      {
        product: { slug: p.slug, name: p.name, images: p.images, variants: p.variants },
        variant: v.label,
        price: v.priceTry,
        regular: v.regularTry,
        percent: v.regularTry != null ? discountPercent(v.priceTry, v.regularTry) : undefined,
        dateLabel: v.regularTry != null ? saleDateLabel(v.saleStartsAt, v.saleEndsAt) : null,
        image: d.image ?? p.images[0] ?? null,
      },
    ];
  });
  const heroSlides = [
    { title: settings.hero.headline, text: settings.hero.subtitle, image: settings.hero.image, mobileImage: settings.hero.mobileImage, cta: { label: "Ürünleri Keşfet", href: "/urunler" } },
    ...settings.heroSlides.map((x) => ({ title: x.title, text: x.text, image: x.image, mobileImage: x.mobileImage, cta: { label: x.ctaLabel || "Ürünleri Keşfet", href: x.ctaHref || "/urunler" } })),
  ];
  // Client order: Keyif Paketleri first, then the other category rows.
  const packs = sections.filter((x) => x.category.slug === "paketler");
  const rows = sections.filter((x) => x.category.slug !== "paketler");
  const roasted = all.filter((p) => p.freshRoasted && p.status !== "unavailable").slice(0, 8);
  const faqTeaser = faq.flatMap((g) => g.items).slice(0, 3);
  const shopPhotos = settings.shopPhotos;
  const wa = (m: string) => whatsappUrl(settings.whatsappNumber, m);
  const ordering = settings.orders.enabled;
  // Shortcut tiles follow the admin data: a tile shows only when its page has products
  // (Fırsatlar = a size with an old price, Çok Satanlar = "Öne çıkan", Taze = "Taze kavrulmuş", Hediye = "Hediyelik").
  const live = all.filter((p) => p.status !== "unavailable");
  const shortcuts = [
    live.some((p) => p.variants.some((v) => v.regularTry != null)) && { href: "/firsatlar", label: "Fırsatlar", Icon: BadgePercent },
    live.some((p) => p.featured) && { href: "/cok-satanlar", label: "Çok Satanlar", Icon: Flame },
    packs[0] && { href: `/kategori/${packs[0].category.slug}`, label: "Keyif Paketleri", Icon: PackageOpen },
    roasted.length > 0 && { href: "/taze-kavrulmus", label: "Taze Kavrulmuş", Icon: Bean },
    { href: "/hediye", label: "Hediye", Icon: Gift },
    ordering && { href: "/hesabim", label: "Tekrar Sipariş", Icon: RefreshCw },
  ].filter((x): x is { href: string; label: string; Icon: typeof Gift } => Boolean(x));

  return (
    <>
      {/* No deal banners yet: the classic hero (admin → Mağaza Bilgileri → Ana sayfa) */}
      {deals.length === 0 && <HeroSlider slides={heroSlides} whatsappHref={wa(GENERIC_MESSAGE)} decoration={<HeroDecoration />} />}

      <div className="paper">
        {deals.length > 0 && <h1 className="sr-only">{heroSlides[0].title}</h1>}
        <div className="container-site space-y-6 pb-10 pt-3 md:space-y-9 md:pt-6">
          {deals.length > 0 && (
            <>
              {/* Deal banners (admin → Mağaza Bilgileri → Ana sayfa → Fırsat kartları) */}
              <BannerSlider label="Fırsatlar">
                {deals.map((d, i) => (
                  <DealBanner key={`${d.product.slug}-${d.variant}`} deal={d} eager={i === 0} headingLevel="h2" />
                ))}
              </BannerSlider>
            </>
          )}

          {/* Shortcut tiles */}
          <nav aria-label="Kısayollar">
            <ul className="grid gap-1 min-[400px]:gap-1.5 sm:gap-2.5" style={{ gridTemplateColumns: `repeat(${shortcuts.length}, minmax(0, 1fr))` }}>
              {shortcuts.map(({ href, label, Icon }, i) => (
                <li key={label}>
                  <Link
                    href={href}
                    className={cn(
                      "flex aspect-[0.82] flex-col items-center justify-center gap-1 rounded-xl px-0 text-center shadow-sm transition-transform hover:-translate-y-0.5 sm:aspect-auto sm:h-[60px] sm:flex-row sm:gap-2 sm:px-2 motion-reduce:hover:translate-y-0",
                      i % 2 === 0 ? "on-dark bg-forest-950 text-white" : "bg-gold-400 text-forest-950",
                    )}
                  >
                    <Icon aria-hidden="true" className={cn("h-6 w-6 shrink-0", i % 2 === 0 ? "text-gold-400" : "text-forest-950")} strokeWidth={2.1} />
                    <span className="text-[9.5px] font-bold leading-[1.1] tracking-[-0.02em] min-[380px]:text-[10.5px] min-[400px]:text-[11.5px] sm:text-[14px] sm:tracking-normal">{label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Categories: 4 per row on phones (admin → Kategoriler, picture and order) */}
          <section aria-labelledby="cats-title">
            <BarTitle id="cats-title" title="Kategoriler" href="/urunler" more="Tüm Kategoriler" />
            <ul className="mt-2.5 grid grid-cols-4 gap-1.5 sm:gap-2.5 lg:grid-cols-8">
              {cats.map((c) => (
                <li key={c.slug} className="min-w-0">
                  <Link href={`/kategori/${c.slug}`} className="group flex h-full flex-col overflow-hidden rounded-xl border border-line bg-white transition-shadow hover:shadow-card">
                    <ImageSlot image={c.image} icon={categoryIcons[c.icon]} sizes="(max-width: 1024px) 25vw, 150px" className="m-1 mb-0 aspect-square rounded-lg transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:group-hover:scale-100" />
                    <span className="flex min-h-[34px] flex-1 items-center justify-center px-1 py-1 text-center text-[12.5px] font-bold leading-tight text-ink-900 min-[400px]:text-[13.5px] sm:text-[15px]">{c.name}</span>
                  </Link>
                </li>
              ))}
              {cats.length % 4 !== 0 && (
                <li className={cn("min-w-0", cats.length % 8 === 0 && "lg:hidden")}>
                  <Link href="/urunler" className="on-dark flex h-full flex-col overflow-hidden rounded-xl bg-forest-950 text-white transition-shadow hover:shadow-card">
                    <span className="m-1 mb-0 grid aspect-square place-items-center rounded-lg bg-white/5">
                      <LayoutGrid aria-hidden="true" className="h-[38%] w-[38%] text-gold-400" />
                    </span>
                    <span className="flex min-h-[34px] flex-1 items-center justify-center px-1 py-1 text-center text-[12.5px] font-bold leading-tight min-[400px]:text-[13.5px] sm:text-[15px]">Tüm Ürünler</span>
                  </Link>
                </li>
              )}
            </ul>
          </section>

          {/* Active campaigns (admin → Kampanyalar); hidden when none are running */}
          {campaigns.length > 0 && <CampaignStrip campaigns={campaigns.slice(0, 2)} more={campaigns.length > 2} />}

          {/* Best sellers (admin → Ürünler → “Çok satan” star) */}
          {featured.length > 0 && <ProductRow id="featured-title" title="Çok Satanlar" href="/cok-satanlar" products={featured} priority />}

          {/* Keyif Paketleri right after the best sellers (client order) */}
          {packs.map(({ category, products }) => (
            <ProductRow key={category.slug} id={`home-cat-${category.slug}`} title={category.name} href={`/kategori/${category.slug}`} products={products} />
          ))}

          {/* Fresh roasted (admin → Ürünler → “Taze kavrulmuş”); hidden when no product is marked */}
          {roasted.length > 0 && <ProductRow id="roasted-title" title={settings.roasted.title ?? "Her Gün Dükkânımızda Kavuruyoruz"} href="/taze-kavrulmus" products={roasted} />}

          {/* One row per category (admin → Kategoriler → “Ana sayfada ürün bölümü göster”, ordered by “Sıra”) */}
          {rows.map(({ category, products }) => (
            <ProductRow key={category.slug} id={`home-cat-${category.slug}`} title={category.name} href={`/kategori/${category.slug}`} products={products} />
          ))}
        </div>
      </div>

      {settings.giftBanner.enabled && <GiftBanner products={giftPics} ordering={ordering} title={settings.giftBanner.title} text={settings.giftBanner.text} />}

      {/* How ordering works — online cart when ordering is on, WhatsApp otherwise */}
      <section aria-labelledby="how-title" className="section-y border-t border-line">
        <div className="container-site">
          <SectionHeading id="how-title" title="Nasıl Sipariş Verilir?" />
          <ol className="grid gap-3 md:grid-cols-3 md:gap-5">
            {(ordering
              ? [
                  { Icon: Search, title: "Ürünü seçin", text: "Kategorilere göz atın, ürünü ve gramajı seçip sepete ekleyin." },
                  { Icon: MapPin, title: "Adres ve saati seçin", text: "Konya içindeki adresinizi ve size uygun teslimat saat aralığını seçin. Üye olmanız gerekmez." },
                  { Icon: PackageCheck, title: "Kapıda ödeyin", text: "Siparişiniz kapınıza gelir; ödemeyi nakit veya kartla teslimatta yaparsınız." },
                ]
              : [
                  { Icon: Search, title: "Ürünü seçin", text: "Kategorilere göz atın, ilgilendiğiniz ürünü ve gramajı belirleyin." },
                  { Icon: MessageCircle, title: "WhatsApp’tan yazın", text: "Ürün sayfasındaki WhatsApp düğmesi, ürün ve gramaj bilgisini içeren mesajı sizin için hazırlar." },
                  { Icon: PackageCheck, title: "Mağazamız teyit etsin", text: "Güncel stok, fiyat ve teslimat bilgisini mağazamız sizinle paylaşır." },
                ]
            ).map(({ Icon, title, text }, n) => (
              <li key={title} className="relative flex gap-4 rounded-card border border-line bg-white p-4 md:block md:p-6">
                <span aria-hidden="true" className="absolute right-5 top-4 hidden font-display text-[40px] leading-none text-gold-400/40 md:block">{n + 1}</span>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-forest-900 md:h-12 md:w-12">
                  <Icon aria-hidden="true" className="h-5 w-5 text-gold-200 md:h-6 md:w-6" />
                </span>
                <span className="block min-w-0">
                  <h3 className="font-display text-[19px] text-forest-900 md:mt-4 md:text-[21px]">
                    <span className="mr-1.5 text-gold-600 md:hidden">{n + 1}.</span>
                    {title}
                  </h3>
                  <p className="mt-1 text-[15px] text-ink-600 md:mt-1.5 md:text-base">{text}</p>
                </span>
              </li>
            ))}
          </ol>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            {ordering && (
              <Link href="/urunler" className="btn-gold w-full px-6 sm:w-auto">
                Alışverişe Başla
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            )}
            <a href={wa(GENERIC_MESSAGE)} target="_blank" rel="noopener noreferrer" className={cn(ordering ? "btn-secondary" : "btn-primary", "w-full px-6 sm:w-auto")} data-wa-source="home-steps">
              <WhatsAppIcon className="h-6 w-6" />
              {ordering ? "WhatsApp’tan Sor" : "WhatsApp’tan Yaz"}
            </a>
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
                Keyfi Kapıda olarak kuruyemiş, kahve, lokum, baharat, çikolata ve şekerleme çeşitlerini Konya Karatay’daki mağazamızda bir araya getiriyoruz. {ordering ? "Ürünleri yerinde görebilir, siteden sipariş verip kapınıza getirtebilir ya da WhatsApp üzerinden sorabilirsiniz." : "Ürünleri yerinde görebilir ya da WhatsApp üzerinden doğrudan sorabilirsiniz."}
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

/** Dark green section title bar with a gold "Tümünü gör ›" link (phone design). */
function BarTitle({ id, title, href, more = "Tümünü gör" }: { id: string; title: string; href?: string; more?: string }) {
  return (
    <div className="bar-title on-dark">
      <h2 id={id} className="min-w-0 truncate font-display text-[19px] font-extrabold tracking-[-0.01em] text-white sm:text-[22px]">
        {title}
      </h2>
      {href && (
        <Link href={href} className="flex min-h-[40px] shrink-0 items-center gap-0.5 text-[14px] font-bold text-gold-400 hover:text-gold-200">
          {more}
          <ChevronRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

/** Title bar + products: a sideways row of 3 cards on phones, a grid on bigger screens. */
function ProductRow({ id, title, href, products, priority = false }: { id: string; title: string; href: string; products: Product[]; priority?: boolean }) {
  return (
    <section aria-labelledby={id}>
      <BarTitle id={id} title={title} href={href} />
      <ProductGrid
        products={products.slice(0, 12)}
        priority={priority}
        className="no-scrollbar -mx-5 mt-2.5 px-5 max-sm:flex max-sm:gap-2 max-sm:overflow-x-auto max-sm:overscroll-x-contain max-sm:pb-1 max-sm:[&>li]:w-[31.5%] max-sm:[&>li]:min-w-[112px] max-sm:[&>li]:shrink-0 sm:mx-0 sm:px-0 lg:[&>li:nth-child(n+11)]:hidden xl:[&>li:nth-child(n+13)]:hidden"
      />
    </section>
  );
}

type CampaignRow = { slug: string; title: string; startsAt: Date; endsAt: Date };
const fmtDate = (d: Date) => new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long" }).format(new Date(d));

function CampaignStrip({ campaigns, more }: { campaigns: CampaignRow[]; more: boolean }) {
  return (
    <section aria-labelledby="campaigns-title" className="rounded-xl border border-gold-400/40 bg-gold-200/40">
      <div className="flex flex-col gap-4 p-4 md:flex-row md:items-center md:justify-between md:p-5">
        <div className="flex items-start gap-3">
          <Tag aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-gold-600" />
          <div>
            <h2 id="campaigns-title" className="font-display text-[22px] text-forest-900">
              Güncel Kampanyalar
            </h2>
            <ul className="mt-1 space-y-1">
              {campaigns.map((c) => (
                <li key={c.slug} className="flex flex-wrap items-center gap-x-3 text-ink-900">
                  <span className="font-semibold">{c.title}</span>
                  <span className="inline-flex items-center gap-1 text-sm text-ink-600">
                    <CalendarDays aria-hidden="true" className="h-4 w-4" />
                    {fmtDate(c.startsAt)} – {fmtDate(c.endsAt)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <Link href="/kampanyalar" className="btn-secondary shrink-0">
          {more ? "Tüm Kampanyalar" : "Kampanya Detayı"}
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </div>
    </section>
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
          <circle key={r} cx="300" cy="300" r={r} stroke="#E2A33A" strokeOpacity={0.18 + i * 0.07} strokeWidth="1" />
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

/** Home: entry to the gift page (İsteme, bayram, misafir, kurumsal). */
function GiftBanner({ products, ordering, title, text }: { products: Product[]; ordering: boolean; title: string | null; text: string | null }) {
  return (
    <section aria-labelledby="gift-title" className="border-t border-line bg-cream-100">
      <div className="container-site grid items-center gap-6 py-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-10 lg:py-14">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-semibold text-gold-600">
            <Gift aria-hidden="true" className="h-4 w-4" /> Hediye ve Özel Gün
          </p>
          <h2 id="gift-title" className="mt-2 font-display text-[28px] font-medium leading-tight text-forest-900 lg:text-[38px]">
            {title ?? "Sevdiklerinize keyif gönderin"}
          </h2>
          <p className="mt-3 max-w-prose text-ink-600">
            {text ??
              (ordering
              ? "İsteme, bayram, misafir ve kurumsal hediyeler için kahve, lokum ve kuruyemiş. Notunuzu yazın, Konya içinde kapıya teslim edelim."
              : "İsteme, bayram, misafir ve kurumsal hediyeler için kahve, lokum ve kuruyemiş. Hediye siparişleriniz için bize WhatsApp’tan yazın.")}
          </p>
          <ul className="mt-4 flex flex-wrap gap-2 text-sm">
            {["İsteme ve söz", "Bayram", "Misafir", "Kurumsal"].map((o) => (
              <li key={o} className="rounded-full border border-line bg-white px-3 py-1 font-medium text-forest-900">
                {o}
              </li>
            ))}
          </ul>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <Link href="/hediye" className="btn-primary w-full px-6 sm:w-auto">
              Hediyeleri Gör <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
            <Link href="/hediye#toplu" className="btn-secondary w-full px-6 sm:w-auto">
              Toplu / kurumsal sipariş
            </Link>
          </div>
        </div>
        {products.length > 0 && (
          <ul aria-label="Hediyelik ürünlerden örnekler" className={cn("grid gap-3", products.length === 3 ? "grid-cols-3" : "grid-cols-2")}>
            {products.map((p, i) => (
              <li key={p.slug} className={cn("min-w-0", products.length === 3 && i === 1 && "md:translate-y-6")}>
                <Link href={`/urun/${p.slug}`} className="group block overflow-hidden rounded-card border border-line bg-white">
                  <span className="relative block aspect-[4/5] bg-cream-100">
                    <Image src={p.images[0].src} alt="" fill sizes="(min-width: 768px) 16vw, 31vw" className="object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none" />
                  </span>
                  <span className="block truncate px-2.5 py-2 text-[13px] font-semibold text-forest-900 sm:text-sm">{p.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
