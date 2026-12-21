import Image from "next/image";
import Link from "next/link";
import { Droplet, Star, Truck, CreditCard } from "lucide-react";
import { ProductGrid } from "@/components/product/ProductCard";
import { HeroAddressBox } from "@/components/home/HeroAddressBox";
import { AllProducts, HomeShop, MoodPicker } from "@/components/home/HomeShop";
import { BundleCard } from "@/components/home/BundleCard";
import { BUNDLE_CATEGORY, getCategories, getProducts } from "@/lib/catalog";
import { getFaqGroups, getSettings } from "@/lib/settings";
import { prisma } from "@/lib/db";

const fmt1 = (n: number) => n.toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export default async function HomePage() {
  const [cats, products, settings, faq, latestReviews] = await Promise.all([
    getCategories(),
    getProducts(),
    getSettings(),
    getFaqGroups(false),
    prisma.productReview.findMany({ where: { isPublished: true, rating: { gte: 4 }, text: { not: "" } }, orderBy: { createdAt: "desc" }, take: 3, include: { product: { select: { name: true, slug: true } } } }),
  ]);
  const shopCats = cats.filter((c) => c.slug !== BUNDLE_CATEGORY);
  const shop = products.filter((p) => p.category !== BUNDLE_CATEGORY);
  const bundles = products.filter((p) => p.category === BUNDLE_CATEGORY && p.status !== "unavailable");
  const best = shop.filter((p) => p.featured && p.status !== "unavailable").slice(0, 8);
  const g = settings.google;
  const faqItems = faq.flatMap((x) => x.items).slice(0, 6);
  const storePhoto = settings.shopPhotos[0] ?? shopCats.find((c) => c.slug === "kuruyemis")?.image ?? null;
  const heroImage = settings.hero.image;

  return (
    <HomeShop>
      {/* Hero */}
      <section aria-labelledby="hero-title" className="on-dark bg-forest-950 text-white">
        <div className="container-site grid items-center gap-5 py-7 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] md:gap-14 md:py-16">
          <div>
            <h1 id="hero-title" className="font-display text-[36px] font-bold leading-[1.08] md:text-[clamp(36px,5vw,56px)]">
              {settings.hero.headline}
            </h1>
            <p className="mb-[22px] mt-3 max-w-[46ch] text-lg text-[#d5e0da]">{settings.hero.subtitle}</p>
            <HeroAddressBox />
          </div>
          {heroImage && (
            <div className="relative -order-1 md:order-none">
              <Image src={heroImage.src} alt={heroImage.alt} width={1200} height={960} priority sizes="(max-width: 760px) 100vw, 50vw" className="aspect-[16/10] w-full rounded-[22px] object-cover md:aspect-[5/4]" />
              {g && (
                <a
                  href={g.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute bottom-2.5 left-2.5 flex items-center gap-2.5 rounded-[14px] bg-white px-3.5 py-2.5 text-ink-900 shadow-[0_8px_24px_#0006] md:-left-3.5 md:bottom-[22px]"
                >
                  <b className="font-display text-[28px]">{fmt1(g.rating)}</b>
                  <span>
                    <span className="text-[#c58a00]">★★★★★</span>
                    <small className="block text-[13px] text-ink-600">Google’da {g.count} yorum</small>
                  </span>
                </a>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Trust row */}
      <div className="container-site grid grid-cols-2 gap-3 py-[22px] lg:grid-cols-4">
        {[
          { Icon: Truck, t: "Aynı gün teslimat", s: "Saat aralığını siz seçin" },
          { Icon: CreditCard, t: "Kapıda ödeme", s: "Nakit veya kredi kartı" },
          { Icon: Droplet, t: "Her gün taze", s: "Kendi mağazamızdan" },
          ...(g ? [{ Icon: Star, t: `Google’da ${fmt1(g.rating)} puan`, s: "Gerçek müşteri yorumları" }] : []),
        ].map(({ Icon, t, s }) => (
          <div key={t} className="flex items-center gap-2.5 text-[15px]">
            <Icon aria-hidden="true" className="h-[34px] w-[34px] shrink-0 text-forest-800" strokeWidth={1.6} />
            <span>
              <b className="block">{t}</b>
              <small className="text-[13px] text-ink-600">{s}</small>
            </span>
          </div>
        ))}
      </div>

      <MoodPicker moods={settings.moods} />

      {/* Categories */}
      <section aria-labelledby="cats-title" className="container-site py-7 md:py-12">
        <h2 id="cats-title" className="mb-4 font-display text-[28px] text-forest-900 md:text-[38px]">
          Kategoriler
        </h2>
        <ul className="grid grid-cols-3 gap-3 lg:grid-cols-6">
          {shopCats.map((c) => (
            <li key={c.slug}>
              <Link href={`/kategori/${c.slug}`} className="relative block aspect-square overflow-hidden rounded-2xl bg-forest-900 text-white">
                {c.image && <Image src={c.image.src} alt="" fill sizes="(max-width: 1000px) 33vw, 200px" className="object-cover" />}
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-b from-transparent to-[#071f1ae6] px-3 pb-2.5 pt-7 font-display text-[17px] font-bold md:text-[19px]">{c.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {best.length > 0 && (
        <section aria-labelledby="best-title" className="container-site pb-7 md:pb-12">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
            <h2 id="best-title" className="font-display text-[28px] text-forest-900 md:text-[38px]">
              Çok satanlar
            </h2>
            <p className="text-ink-600">En çok tercih edilenler</p>
          </div>
          <ProductGrid products={best} />
        </section>
      )}

      {bundles.length > 0 && (
        <section aria-labelledby="pk-title" className="container-site pb-7 md:pb-12">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
            <h2 id="pk-title" className="font-display text-[28px] text-forest-900 md:text-[38px]">
              Hazır keyif paketleri
            </h2>
            <p className="text-ink-600">Tek dokunuşla sepete</p>
          </div>
          <ul className="grid gap-4 md:grid-cols-3">
            {bundles.map((p) => (
              <li key={p.slug} className="flex">
                <BundleCard product={p} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {g && (
        <section aria-labelledby="rv-title" id="yorumlar" className="bg-cream-100 py-7 md:py-12">
          <div className="container-site">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
              <h2 id="rv-title" className="font-display text-[28px] text-forest-900 md:text-[38px]">
                Müşterilerimiz ne diyor?
              </h2>
              <p className="text-ink-600">Puanımız Google İşletme profilimizden</p>
            </div>
            <div className="grid items-start gap-7 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
              <div className="rounded-[18px] border border-[#e6dcc4] bg-white p-[22px]">
                <div className="font-display text-[64px] font-bold leading-none text-forest-950">{fmt1(g.rating)}</div>
                <div className="text-2xl tracking-[2px] text-[#c58a00]">★★★★★</div>
                <p className="mb-3.5 mt-1.5 text-[15px] text-ink-600">Google’da {g.count} yorum · Keyf-i Kuruyemiş, Karatay</p>
                <a href={g.url} target="_blank" rel="noopener noreferrer" className="mt-2 flex min-h-[46px] items-center justify-center rounded-xl bg-forest-950 font-bold text-white">
                  Google’da tüm yorumları gör
                </a>
                <a href={g.url} target="_blank" rel="noopener noreferrer" className="mt-2 flex min-h-[46px] items-center justify-center rounded-xl border border-forest-950 font-bold text-forest-950">
                  Siz de yorum yazın
                </a>
              </div>
              {latestReviews.length > 0 ? (
                <ul className="grid gap-3.5 lg:grid-cols-3">
                  {latestReviews.map((r) => (
                    <li key={r.id} className="flex flex-col gap-2 rounded-2xl border border-[#e6dcc4] bg-white p-4">
                      <div className="flex items-center gap-2.5">
                        <span className="grid h-10 w-10 place-items-center rounded-full bg-cream-100 font-extrabold text-forest-800">{r.authorName[0]}</span>
                        <span>
                          <b>{r.authorName}</b>
                          <small className="block text-[13px] text-[#1f7a4d]">Doğrulanmış alıcı · {r.product.name}</small>
                        </span>
                      </div>
                      <span className="text-[#c58a00]">{"★".repeat(r.rating)}</span>
                      <p className="text-[15px]">{r.text}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="self-center text-ink-600">
                  Müşteri yorumlarının tamamını Google’da okuyabilirsiniz. Sitemizden aldığınız ürünleri, teslim edildikten sonra sipariş sayfanızdan puanlayabilirsiniz.
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      <AllProducts products={shop} categories={shopCats.map((c) => ({ slug: c.slug, name: c.name }))} moods={settings.moods} />

      {/* How to order */}
      <section aria-labelledby="how-title" className="on-dark bg-forest-950 py-7 text-white md:py-12">
        <div className="container-site">
          <h2 id="how-title" className="mb-4 font-display text-[28px] md:text-[38px]">
            Nasıl sipariş verilir?
          </h2>
          <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Mahallenizi seçin", "Teslimat ücreti ve en düşük sipariş tutarını hemen görürsünüz."],
              ["Ürünleri ekleyin", "Gramajı seçin, kilo fiyatı her üründe yazar."],
              ["Saat aralığı seçin", "Bugün veya ileri bir gün, size uyan 2 saatlik aralık."],
              ["Kapıda ödeyin", "Nakit veya kartla. Üye olmadan da sipariş verebilirsiniz."],
            ].map(([t, s], i) => (
              <li key={t} className="rounded-2xl bg-forest-900 p-[18px]">
                <b className="mb-2.5 grid h-10 w-10 place-items-center rounded-full bg-gold-400 text-lg text-forest-950">{i + 1}</b>
                <h3 className="mb-1 font-display text-[21px] font-bold">{t}</h3>
                <p className="text-[15px] text-[#d5dfd9]">{s}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* FAQ + store */}
      <section className="container-site grid gap-7 py-7 md:grid-cols-2 md:py-12">
        <div id="sss">
          <h2 className="mb-4 font-display text-[28px] text-forest-900 md:text-[38px]">Sıkça sorulan sorular</h2>
          {faqItems.map((f) => (
            <details key={f.q} className="border-b border-[#e6dcc4]">
              <summary className="min-h-[44px] cursor-pointer py-3.5 font-bold">{f.q}</summary>
              <p className="pb-3.5 text-ink-600">{f.a}</p>
            </details>
          ))}
          <Link href="/sikca-sorulan-sorular" className="mt-3 inline-flex min-h-[44px] items-center font-semibold text-forest-900 underline underline-offset-4">
            Tüm sorular
          </Link>
        </div>
        <div id="hakkimizda" className="overflow-hidden rounded-[18px] border border-[#e6dcc4] bg-white">
          {storePhoto && (
            <div className="relative h-[200px]">
              <Image src={storePhoto.src} alt={storePhoto.alt || "Keyf-i Kuruyemiş mağazası ürünleri"} fill sizes="(max-width: 760px) 100vw, 50vw" className="object-cover" />
            </div>
          )}
          <div className="p-[18px]">
            <h2 className="font-display text-[28px] text-forest-900">Keyf-i Kuruyemiş</h2>
            <p className="mt-1.5 text-ink-600">Kuruyemiş, kahve, lokum, baharat, çikolata ve şekerleme çeşitlerini Karatay’daki mağazamızda bir araya getiriyoruz.</p>
            <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3.5 gap-y-1.5 text-[15px]">
              <dt className="text-ink-600">Adres</dt>
              <dd>{settings.shortAddress}</dd>
              {settings.openingHours.length > 0 && (
                <>
                  <dt className="text-ink-600">Saatler</dt>
                  <dd>{settings.openingHours.map((h) => `${h.days} ${h.hours}`).join(" · ")}</dd>
                </>
              )}
              <dt className="text-ink-600">WhatsApp</dt>
              <dd>{settings.whatsappDisplay}</dd>
              <dt className="text-ink-600">Instagram</dt>
              <dd>
                <a href={settings.instagram.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                  {settings.instagram.handle}
                </a>
              </dd>
            </dl>
            <Link href="/iletisim" className="btn-secondary mt-4">
              İletişim ve yol tarifi
            </Link>
          </div>
        </div>
      </section>
    </HomeShop>
  );
}
