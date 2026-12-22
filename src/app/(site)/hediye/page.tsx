import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Gift, HandHeart, MoonStar, PackageCheck, PenLine, Store, Truck, Users } from "lucide-react";
import { PageHeader, SectionHeading } from "@/components/ui/primitives";
import { StatePanel } from "@/components/ui/StatePanel";
import { ProductGrid } from "@/components/product/ProductCard";
import { GiftRequestForm } from "@/components/shop/GiftRequestForm";
import { getProducts } from "@/lib/catalog";
import { isBundle } from "@/lib/catalog/types";
import { formatTry } from "@/lib/catalog/query";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Hediye ve Özel Gün",
  description: "İsteme, bayram, misafir ve kurumsal hediyeler için kuruyemiş, lokum ve kahve. Hediye notuyla Konya içinde kapıya teslim.",
  alternates: { canonical: "/hediye" },
};
export const revalidate = 3600;

const OCCASIONS = [
  { Icon: HandHeart, title: "İsteme ve söz", text: "Kahve, lokum ve çikolata ile tatlı bir başlangıç." },
  { Icon: MoonStar, title: "Bayram ziyareti", text: "Bayram sofrası ve ziyaretler için kuruyemiş ve lokum." },
  { Icon: Users, title: "Misafir ağırlama", text: "Çay ve kahve yanına karışık lezzetler." },
  { Icon: Building2, title: "Kurumsal hediye", text: "Çalışanlarınız ve müşterileriniz için toplu sipariş.", href: "#toplu" },
];

export default async function GiftPage() {
  const [all, settings] = await Promise.all([getProducts(), getSettings()]);
  const available = all.filter((p) => p.status !== "unavailable");
  const marked = available.filter((p) => p.giftable);
  // Until the shop marks gift products, the ready-made bundles are shown.
  const products = marked.length ? marked : available.filter(isBundle);
  const o = settings.orders;
  const wrap = o.giftWrap.enabled ? (o.giftWrap.fee > 0 ? `hediye paketi ${formatTry(o.giftWrap.fee)}` : "hediye paketi ücretsiz") : null;

  return (
    <>
      <PageHeader
        title="Hediye ve Özel Gün"
        lead="Sevdiklerinize Konya içinde kapıya teslim hediye gönderin: notunuzu yazın, biz paketleyip seçtiğiniz saatte ulaştıralım."
        crumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "Hediye ve Özel Gün" }]}
      />

      <div className="container-site py-10 lg:py-14">
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
          {OCCASIONS.map(({ Icon, title, text, href }) => (
            <li key={title} className="min-w-0">
              <a href={href ?? "#urunler"} className="flex h-full flex-col rounded-card border border-line bg-white p-4 transition hover:border-forest-800 sm:p-5">
                <Icon aria-hidden="true" className="h-6 w-6 text-gold-600" />
                <b className="mt-2 font-display text-lg leading-tight text-forest-900 sm:text-xl">{title}</b>
                <span className="mt-1 text-sm text-ink-600">{text}</span>
              </a>
            </li>
          ))}
        </ul>

        <section id="urunler" aria-labelledby="gift-products" className="scroll-mt-28 pt-12 lg:pt-16">
          <SectionHeading id="gift-products" title="Hediyelik ürünler" lead={marked.length ? undefined : "Hazır keyif paketlerimiz hediye için de idealdir."} />
          {products.length ? (
            <ProductGrid products={products} />
          ) : (
            <StatePanel icon={Gift} title="Hediyelik ürünler yakında" text="Hediye için ürün önerisi almak isterseniz aşağıdan bize yazın.">
              <Link href="/urunler" className="btn-primary">
                Tüm Ürünler
              </Link>
            </StatePanel>
          )}
        </section>

        {o.enabled && (
          <section aria-labelledby="gift-how" className="mt-12 rounded-panel border border-line bg-cream-100/60 p-5 sm:p-8 lg:mt-16">
            <h2 id="gift-how" className="font-display text-2xl text-forest-900 lg:text-3xl">
              Hediye nasıl gönderilir?
            </h2>
            <ol className="mt-5 grid gap-4 md:grid-cols-3">
              {[
                { Icon: PackageCheck, title: "Ürünleri sepete ekleyin", text: "Hazır paket seçin veya kendi karışımınızı oluşturun." },
                { Icon: PenLine, title: "“Bu bir hediye” deyin", text: `Siparişte işaretleyin ve kart notunuzu yazın${wrap ? `; ${wrap}` : ""}.` },
                o.pickup.enabled
                  ? { Icon: Truck, title: "Adrese gönderin ya da alın", text: "Alıcının adresine seçtiğiniz saatte teslim edelim veya mağazadan alın." }
                  : { Icon: Truck, title: "Alıcının adresine gönderin", text: "Seçtiğiniz gün ve saat aralığında kapıya teslim edelim." },
              ].map(({ Icon, title, text }, i) => (
                <li key={title} className="flex gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-forest-900 font-bold text-cream-50">{i + 1}</span>
                  <span className="min-w-0">
                    <b className="flex items-center gap-1.5 font-semibold text-forest-900">
                      <Icon aria-hidden="true" className="h-4 w-4 text-gold-600" /> {title}
                    </b>
                    <span className="text-sm text-ink-600">{text}</span>
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-5 text-sm text-ink-600">
              Ödeme teslimatta alınır. Alıcı adına sipariş verirken alıcının adını ve telefonunu teslimat adresine yazın.
              {o.pickup.enabled && (
                <>
                  {" "}
                  <Store aria-hidden="true" className="inline h-4 w-4 align-text-bottom text-gold-600" /> Mağazadan teslimde teslimat ücreti yoktur.
                </>
              )}
            </p>
          </section>
        )}

        <section id="toplu" aria-labelledby="bulk" className="mt-12 grid scroll-mt-28 gap-6 lg:mt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-10">
          <div>
            <h2 id="bulk" className="font-display text-2xl text-forest-900 lg:text-3xl">
              Toplu ve kurumsal sipariş
            </h2>
            <p className="mt-3 text-ink-600">
              Bayram, yılbaşı, düğün, nişan veya firma hediyeleri için adet, bütçe ve tarihinizi yazın; size uygun paket önerisi ve fiyatla WhatsApp’tan dönüş yapalım.
            </p>
            <p className="mt-3 text-sm text-ink-600">Form bilgileri sitede saklanmaz; WhatsApp mesajı olarak hazırlanır, siz gönderirsiniz.</p>
          </div>
          <GiftRequestForm whatsappNumber={settings.whatsappNumber} />
        </section>
      </div>
    </>
  );
}
