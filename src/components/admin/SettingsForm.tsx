"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, CheckCircle2, Plus, Save, Trash2, Truck, XCircle } from "lucide-react";
import { saveSettingsAction, setDealSaleAction } from "@/app/admin/actions";
import { dayInputFromIso, discountPercent, isoFromDayInput } from "@/lib/catalog/pricing";
import { ImagePicker, SingleImagePicker, type MediaItem } from "./ImagePicker";
import { Card, Field, Select, TextArea, TextInput, Toggle, btn, useToast } from "./ui";

export interface SettingsValues {
  whatsappNumber: string;
  whatsappDisplay: string;
  phoneTel: string;
  phoneDisplay: string;
  instagramHandle: string;
  instagramUrl: string;
  addressNeighbourhood: string;
  addressDistrict: string;
  addressCity: string;
  addressStreet: string;
  mapUrl: string;
  mapEmbedUrl: string;
  openingHours: { days: string; hours: string }[];
  heroHeadline: string;
  heroSubtitle: string;
  heroImage: { src: string; alt: string } | null;
  brandTagline: string;
  heroImageMobile: { src: string; alt: string } | null;
  dealCards: DealCardValue[];
  heroSlides: HeroSlideValue[];
  aboutStory: string[];
  shopPhotos: { src: string; alt: string }[];
  announcementText: string;
  announcementActive: boolean;
  logo: { src: string; alt: string } | null;
  ordersEnabled: boolean;
  cashOnDelivery: boolean;
  cardOnDelivery: boolean;
  minOrderAmount: string;
  deliveryAreaNote: string;
  pickupEnabled: boolean;
  pickupNote: string;
  giftWrapEnabled: boolean;
  giftWrapFee: string;
  giftBannerEnabled: boolean;
  giftBannerTitle: string;
  giftBannerText: string;
  roastedTitle: string;
  roastedText: string;
  orderNotifyEmail: string;
  sellerName: string;
  taxOffice: string;
  taxNumber: string;
  sellerAddress: string;
  contactEmail: string;
  chamberRegistryNo: string;
  foodRegistrationNo: string;
  etbisNo: string;
  etbisUrl: string;
  gaMeasurementId: string;
  googleRating: string;
  googleReviewCount: string;
  googleMapsUrl: string;
}

export interface OrderReadiness {
  zones: number;
  slots: number;
  docs: { title: string; ok: boolean }[];
}

/** "45,50" / "45.50" / "" → number | null */
const toMoney = (v: string): number | null => {
  const t = v.trim().replace(/\s/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".");
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
};

const TABS = [
  { id: "iletisim", label: "İletişim" },
  { id: "konum", label: "Adres ve saatler" },
  { id: "anasayfa", label: "Ana sayfa" },
  { id: "hakkimizda", label: "Hakkımızda" },
  { id: "duyuru", label: "Duyuru" },
  { id: "siparis", label: "Sipariş" },
  { id: "yasal", label: "Yasal bilgiler" },
  { id: "logo", label: "Logo" },
] as const;

export function SettingsForm({
  initial,
  media,
  mailEnabled,
  readiness,
  products,
}: {
  initial: SettingsValues;
  media: MediaItem[];
  mailEnabled: boolean;
  readiness: OrderReadiness;
  products: DealProductOption[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("iletisim");
  const [v, setV] = useState(initial);
  const set = <K extends keyof SettingsValues>(k: K, val: SettingsValues[K]) => setV((s) => ({ ...s, [k]: val }));

  const save = () =>
    start(async () => {
      const money = { minOrderAmount: toMoney(v.minOrderAmount), giftWrapFee: toMoney(v.giftWrapFee) };
      if (Object.values(money).some((n) => Number.isNaN(n))) {
        setTab("siparis");
        return toast("error", "Tutarları yalnızca rakamla girin (örn. 50 veya 49,90).");
      }
      if (v.gaMeasurementId.trim() && !/^G-[A-Z0-9]{4,20}$/i.test(v.gaMeasurementId.trim())) {
        setTab("yasal");
        return toast("error", "Google Analytics ölçüm kimliği G-XXXXXXX biçiminde olmalı.");
      }
      const rating = v.googleRating.trim() ? Number(v.googleRating.trim().replace(",", ".")) : null;
      const reviewCount = v.googleReviewCount.trim() ? Number(v.googleReviewCount.trim().replace(/\D/g, "")) : null;
      if (rating !== null && !(rating >= 1 && rating <= 5)) {
        setTab("konum");
        return toast("error", "Google puanı 1 ile 5 arasında olmalı (örn. 4,8).");
      }
      if (rating !== null && !reviewCount) {
        setTab("konum");
        return toast("error", "Google puanı için yorum sayısını da girin.");
      }
      if (v.ordersEnabled && !v.cashOnDelivery && !v.cardOnDelivery) {
        setTab("siparis");
        return toast("error", "Online sipariş açıkken en az bir ödeme yöntemi seçili olmalı.");
      }
      const r = await saveSettingsAction({
        ordersEnabled: v.ordersEnabled,
        cashOnDelivery: v.cashOnDelivery,
        cardOnDelivery: v.cardOnDelivery,
        ...money,
        deliveryAreaNote: v.deliveryAreaNote,
        pickupEnabled: v.pickupEnabled,
        pickupNote: v.pickupNote,
        giftWrapEnabled: v.giftWrapEnabled,
        giftBannerEnabled: v.giftBannerEnabled,
        giftBannerTitle: v.giftBannerTitle,
        giftBannerText: v.giftBannerText,
        roastedTitle: v.roastedTitle,
        roastedText: v.roastedText,
        orderNotifyEmail: v.orderNotifyEmail,
        sellerName: v.sellerName,
        taxOffice: v.taxOffice,
        taxNumber: v.taxNumber,
        sellerAddress: v.sellerAddress,
        contactEmail: v.contactEmail,
        chamberRegistryNo: v.chamberRegistryNo,
        foodRegistrationNo: v.foodRegistrationNo,
        etbisNo: v.etbisNo,
        etbisUrl: v.etbisUrl,
        gaMeasurementId: v.gaMeasurementId.trim().toUpperCase(),
        googleRating: rating === null ? null : Math.round(rating * 10) / 10,
        googleReviewCount: rating === null ? null : reviewCount,
        googleMapsUrl: v.googleMapsUrl,
        whatsappNumber: v.whatsappNumber.replace(/\D/g, ""),
        whatsappDisplay: v.whatsappDisplay,
        phoneTel: v.phoneTel.replace(/[^\d+]/g, ""),
        phoneDisplay: v.phoneDisplay,
        instagramHandle: v.instagramHandle,
        instagramUrl: v.instagramUrl,
        addressNeighbourhood: v.addressNeighbourhood,
        addressDistrict: v.addressDistrict,
        addressCity: v.addressCity,
        addressStreet: v.addressStreet,
        mapUrl: v.mapUrl,
        mapEmbedUrl: v.mapEmbedUrl,
        openingHours: v.openingHours.filter((h) => h.days.trim() && h.hours.trim()),
        heroHeadline: v.heroHeadline,
        heroSubtitle: v.heroSubtitle,
        heroImageUrl: v.heroImage?.src ?? null,
        heroImageAlt: v.heroImage?.alt ?? null,
        heroImageMobileUrl: v.heroImageMobile?.src ?? null,
        dealCards: v.dealCards.filter((d) => d.product),
        heroSlides: v.heroSlides,
        aboutStory: v.aboutStory.map((p) => p.trim()).filter(Boolean),
        shopPhotos: v.shopPhotos,
        announcementText: v.announcementText,
        announcementActive: v.announcementActive,
        logoUrl: v.logo?.src ?? null,
        brandTagline: v.brandTagline,
      });
      if (!r.ok) return toast("error", r.error);
      toast("ok", r.message ?? "Kaydedildi.");
      router.refresh();
    });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="pb-24"
    >
      <div role="tablist" aria-label="Ayar bölümleri" className="mb-6 flex gap-1 overflow-x-auto rounded-lg border border-line bg-white p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`whitespace-nowrap rounded-md px-3 py-2 text-sm font-semibold ${tab === t.id ? "bg-forest-900 text-cream-50" : "text-ink-600 hover:bg-cream-100"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "iletisim" && (
        <Card title="İletişim kanalları" description="WhatsApp numarası tüm “WhatsApp’tan sor” butonlarında kullanılır. Değiştirmeden önce numarayı test edin.">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="WhatsApp numarası (yalnızca rakam)" hint="Ülke koduyla: 905xxxxxxxxx">
              {(id) => <TextInput id={id} value={v.whatsappNumber} onChange={(e) => set("whatsappNumber", e.target.value)} inputMode="numeric" required />}
            </Field>
            <Field label="WhatsApp (görünen biçim)" hint="+90 5xx xxx xx xx">
              {(id) => <TextInput id={id} value={v.whatsappDisplay} onChange={(e) => set("whatsappDisplay", e.target.value)} required />}
            </Field>
            <Field label="Sabit telefon (arama için)" hint="Boş bırakılırsa sitede gösterilmez. Örn. +903320000000">
              {(id) => <TextInput id={id} value={v.phoneTel} onChange={(e) => set("phoneTel", e.target.value)} inputMode="tel" />}
            </Field>
            <Field label="Telefon (görünen biçim)">{(id) => <TextInput id={id} value={v.phoneDisplay} onChange={(e) => set("phoneDisplay", e.target.value)} />}</Field>
            <Field label="Instagram kullanıcı adı">{(id) => <TextInput id={id} value={v.instagramHandle} onChange={(e) => set("instagramHandle", e.target.value)} />}</Field>
            <Field label="Instagram bağlantısı">{(id) => <TextInput id={id} type="url" value={v.instagramUrl} onChange={(e) => set("instagramUrl", e.target.value)} />}</Field>
          </div>
          {v.whatsappNumber && (
            <a href={`https://wa.me/${v.whatsappNumber.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className={`${btn.secondary} mt-4`}>
              WhatsApp numarasını test et
            </a>
          )}
        </Card>
      )}

      {tab === "konum" && (
        <div className="space-y-6">
          <Card title="Adres" description="Sokak/numara bilgisini yalnızca doğrulandıysa girin.">
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="Mahalle">{(id) => <TextInput id={id} value={v.addressNeighbourhood} onChange={(e) => set("addressNeighbourhood", e.target.value)} />}</Field>
              <Field label="İlçe">{(id) => <TextInput id={id} value={v.addressDistrict} onChange={(e) => set("addressDistrict", e.target.value)} />}</Field>
              <Field label="İl">{(id) => <TextInput id={id} value={v.addressCity} onChange={(e) => set("addressCity", e.target.value)} />}</Field>
              <Field label="Sokak / cadde / no" className="md:col-span-3">
                {(id) => <TextInput id={id} value={v.addressStreet} onChange={(e) => set("addressStreet", e.target.value)} />}
              </Field>
              <Field label="Google Maps bağlantısı" className="md:col-span-3" hint="“Yol tarifi al” butonu için. https:// ile başlamalı.">
                {(id) => <TextInput id={id} type="url" value={v.mapUrl} onChange={(e) => set("mapUrl", e.target.value)} />}
              </Field>
              <Field label="Google Maps gömme (embed) bağlantısı" className="md:col-span-3" hint="Google Maps → Paylaş → Harita yerleştir → iframe içindeki src adresi (https://www.google.com/maps/embed?...).">
                {(id) => <TextInput id={id} type="url" value={v.mapEmbedUrl} onChange={(e) => set("mapEmbedUrl", e.target.value)} />}
              </Field>
            </div>
          </Card>
          <Card title="Çalışma saatleri" description="Boş bırakılırsa sitede “Çalışma saatleri için WhatsApp’tan bilgi alın” yazar.">
            <div className="space-y-2">
              {v.openingHours.map((h, i) => (
                <div key={i} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2">
                  <TextInput value={h.days} placeholder="Pazartesi – Cumartesi" aria-label={`Satır ${i + 1} günler`} onChange={(e) => set("openingHours", v.openingHours.map((x, j) => (j === i ? { ...x, days: e.target.value } : x)))} />
                  <TextInput value={h.hours} placeholder="09:00 – 21:00" aria-label={`Satır ${i + 1} saatler`} onChange={(e) => set("openingHours", v.openingHours.map((x, j) => (j === i ? { ...x, hours: e.target.value } : x)))} />
                  <button type="button" className={`${btn.ghost} text-error`} aria-label="Satırı sil" onClick={() => set("openingHours", v.openingHours.filter((_, j) => j !== i))}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <button type="button" className={`${btn.secondary} mt-3`} onClick={() => set("openingHours", [...v.openingHours, { days: "", hours: "" }])}>
              <Plus className="h-4 w-4" /> Satır ekle
            </button>
          </Card>
          <Card
            title="Google puanı"
            description="Sitenin üst şeridinde “Google’da 4,8 ★” olarak görünür. Google işletme profilinizdeki puanı ve yorum sayısını yazın; puan alanını boş bırakırsanız sitede gösterilmez."
          >
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="Google puanı" hint="1–5 arası, örn. 4,8">
                {(id) => <TextInput id={id} inputMode="decimal" value={v.googleRating} placeholder="4,8" onChange={(e) => set("googleRating", e.target.value)} />}
              </Field>
              <Field label="Yorum sayısı" hint="Google’daki toplam yorum">
                {(id) => <TextInput id={id} inputMode="numeric" value={v.googleReviewCount} placeholder="19" onChange={(e) => set("googleReviewCount", e.target.value)} />}
              </Field>
              <Field label="Google yorumları bağlantısı" hint="İsteğe bağlı; puana tıklayınca açılır.">
                {(id) => <TextInput id={id} type="url" value={v.googleMapsUrl} placeholder="https://maps.google.com/…" onChange={(e) => set("googleMapsUrl", e.target.value)} />}
              </Field>
            </div>
          </Card>
        </div>
      )}

      {tab === "anasayfa" && (
        <div className="space-y-6">
        <Card title="Karşılama alanı — 1. slayt" description="Ana sayfanın en üstü — yalnızca hiç fırsat kartı yokken gösterilir (fırsat kartı varsa yerine fırsat afişleri çıkar). Ek slayt eklerseniz karşılama alanı birkaç saniyede bir kayan bir slayta dönüşür.">
          <div className="grid gap-4">
            <Field label="Başlık">{(id) => <TextInput id={id} value={v.heroHeadline} onChange={(e) => set("heroHeadline", e.target.value)} maxLength={80} required />}</Field>
            <Field label="Alt metin">{(id) => <TextArea id={id} value={v.heroSubtitle} onChange={(e) => set("heroSubtitle", e.target.value)} maxLength={300} />}</Field>
            <SlideImages
              desktop={v.heroImage}
              mobile={v.heroImageMobile}
              onDesktop={(img) => set("heroImage", img)}
              onMobile={(img) => set("heroImageMobile", img)}
              media={media}
            />
          </div>
        </Card>
        <HeroSlidesEditor value={v.heroSlides} onChange={(x) => set("heroSlides", x)} media={media} />
        <DealCardsEditor value={v.dealCards} onChange={(x) => set("dealCards", x)} media={media} products={products} />
        <Card
          title="Taze kavrulmuş bölümü"
          description="“Çok Satanlar”ın hemen altında gösterilir. Ürünler, “Taze kavrulmuş” işaretli olanlardır (Ürünler sayfasındaki alev simgesi veya ürün formu). İşaretli ürün yoksa bölüm görünmez."
        >
          <div className="grid gap-4">
            <Field label="Başlık" hint="Boş bırakılırsa: Bizim Taze Kavrulmuş Kuruyemişler">
              {(id) => <TextInput id={id} value={v.roastedTitle} maxLength={80} placeholder="Bizim Taze Kavrulmuş Kuruyemişler" onChange={(e) => set("roastedTitle", e.target.value)} />}
            </Field>
            <Field label="Metin" hint="Boş bırakılırsa varsayılan metin gösterilir.">
              {(id) => <TextArea id={id} value={v.roastedText} maxLength={300} placeholder="Dükkânımızda kendi kavurduğumuz kuruyemişler." onChange={(e) => set("roastedText", e.target.value)} />}
            </Field>
          </div>
        </Card>
        <Card
          title="Hediye bölümü"
          description="“Çok Satanlar”ın altındaki hediye tanıtımı. Fotoğraflar “Hediyelik” işaretli ürünlerden gelir (Ürünler sayfasındaki hediye simgesi); işaretli ürün yoksa hazır paketler gösterilir."
        >
          <div className="grid gap-4">
            <Toggle checked={v.giftBannerEnabled} onChange={(x) => set("giftBannerEnabled", x)} label="Ana sayfada göster" />
            <Field label="Başlık" hint="Boş bırakılırsa: Sevdiklerinize keyif gönderin">
              {(id) => <TextInput id={id} value={v.giftBannerTitle} maxLength={80} placeholder="Sevdiklerinize keyif gönderin" onChange={(e) => set("giftBannerTitle", e.target.value)} disabled={!v.giftBannerEnabled} />}
            </Field>
            <Field label="Metin" hint="Boş bırakılırsa varsayılan metin gösterilir.">
              {(id) => (
                <TextArea
                  id={id}
                  value={v.giftBannerText}
                  maxLength={300}
                  placeholder="İsteme, bayram, misafir ve kurumsal hediyeler için kahve, lokum ve kuruyemiş. Notunuzu yazın, Konya içinde kapıya teslim edelim."
                  onChange={(e) => set("giftBannerText", e.target.value)}
                  disabled={!v.giftBannerEnabled}
                />
              )}
            </Field>
          </div>
        </Card>
        </div>
      )}

      {tab === "hakkimizda" && (
        <div className="space-y-6">
          <Card title="Mağaza hikâyesi" description="Hakkımızda sayfasında paragraf olarak gösterilir. Kuruluş yılı, ödül gibi bilgileri yalnızca doğrulandıysa yazın.">
            <div className="space-y-2">
              {v.aboutStory.map((p, i) => (
                <div key={i} className="flex gap-2">
                  <TextArea value={p} rows={3} aria-label={`Paragraf ${i + 1}`} onChange={(e) => set("aboutStory", v.aboutStory.map((x, j) => (j === i ? e.target.value : x)))} />
                  <button type="button" className={`${btn.ghost} text-error`} aria-label="Paragrafı sil" onClick={() => set("aboutStory", v.aboutStory.filter((_, j) => j !== i))}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <button type="button" className={`${btn.secondary} mt-3`} onClick={() => set("aboutStory", [...v.aboutStory, ""])}>
              <Plus className="h-4 w-4" /> Paragraf ekle
            </button>
          </Card>
          <Card title="Gerçek mağaza fotoğrafları" description="Yalnızca mağazanın kendi fotoğraflarını ekleyin. Eklenince Hakkımızda, İletişim ve ana sayfadaki temsili görsellerin yerini alır.">
            <ImagePicker value={v.shopPhotos} onChange={(p) => set("shopPhotos", p)} media={media} max={12} label="Mağaza fotoğrafları" />
          </Card>
        </div>
      )}

      {tab === "duyuru" && (
        <Card title="Duyuru şeridi" description="Sitenin en üstünde ince bir şerit olarak gösterilir (örn. bayram çalışma saatleri).">
          <div className="grid gap-4">
            <Field label="Duyuru metni">{(id) => <TextInput id={id} value={v.announcementText} maxLength={160} onChange={(e) => set("announcementText", e.target.value)} />}</Field>
            <Toggle checked={v.announcementActive} onChange={(x) => set("announcementActive", x)} label="Duyuruyu göster" />
          </div>
        </Card>
      )}

      {tab === "siparis" && (
        <div className="space-y-6">
          <ReadinessCard readiness={readiness} v={v} />
          <Card title="Online sipariş" description="Sepet ve sipariş özelliği. Ödeme yalnızca teslimatta alınır; online ödeme yoktur.">
            <div className="grid gap-4">
              <Toggle checked={v.ordersEnabled} onChange={(x) => set("ordersEnabled", x)} label="Online siparişi aç" hint="Kapalıyken sepet ve “Sepete ekle” düğmeleri gizlenir; WhatsApp ile sipariş devam eder." />
              <Toggle checked={v.cashOnDelivery} onChange={(x) => set("cashOnDelivery", x)} label="Kapıda nakit ödeme" />
              <Toggle checked={v.cardOnDelivery} onChange={(x) => set("cardOnDelivery", x)} label="Kapıda kartla ödeme" hint="Kuryenizde POS cihazı varsa açın." />
            </div>
          </Card>
          <Card title="Teslimat" description="Teslimat bölgeleri, ücretleri ve saat aralıkları “Teslimat” sayfasından yönetilir.">
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="Genel en az sipariş tutarı (₺)" hint="Bölgeye özel tutar girilmişse o geçerlidir.">
                {(id) => <TextInput id={id} inputMode="decimal" value={v.minOrderAmount} onChange={(e) => set("minOrderAmount", e.target.value)} />}
              </Field>
              <Field label="Teslimat bölgesi notu" hint="Sepet ve sipariş sayfasında gösterilir. Örn. “Konya merkez ilçelere teslimat yapılır.”" className="md:col-span-2">
                {(id) => <TextInput id={id} value={v.deliveryAreaNote} maxLength={300} onChange={(e) => set("deliveryAreaNote", e.target.value)} />}
              </Field>
            </div>
            <Link href="/admin/teslimat" className={`${btn.secondary} mt-4`}>
              <Truck className="h-4 w-4" /> Bölgeler ve saat aralıkları
            </Link>
          </Card>
          <Card title="Mağazadan teslim ve hediye paketi" description="Müşteri siparişte “Mağazadan al” seçerse teslimat ücreti alınmaz; teslim saatini aynı saat aralıklarından seçer.">
            <div className="grid gap-4 md:grid-cols-2">
              <Toggle checked={v.pickupEnabled} onChange={(x) => set("pickupEnabled", x)} label="Mağazadan teslim al" hint="Mağaza adresi “İletişim ve adres” sekmesinden alınır." />
              <Field label="Mağazadan teslim notu" hint="Örn. “Siparişiniz hazır olunca sizi arıyoruz.”">
                {(id) => <TextInput id={id} value={v.pickupNote} maxLength={200} onChange={(e) => set("pickupNote", e.target.value)} disabled={!v.pickupEnabled} />}
              </Field>
              <Toggle checked={v.giftWrapEnabled} onChange={(x) => set("giftWrapEnabled", x)} label="Hediye paketi seçeneği" hint="Siparişte “Bu bir hediye” işaretlenince sunulur." />
              <Field label="Hediye paketi ücreti (₺)" hint="Boş bırakırsanız ücretsiz gösterilir.">
                {(id) => <TextInput id={id} inputMode="decimal" value={v.giftWrapFee} onChange={(e) => set("giftWrapFee", e.target.value)} disabled={!v.giftWrapEnabled} />}
              </Field>
            </div>
          </Card>
          <Card
            title="Sipariş bildirimleri"
            description={
              mailEnabled
                ? "Yeni siparişlerde bu adrese e-posta gönderilir. Müşterilere de sipariş ve durum e-postaları gider."
                : "E-posta gönderimi ayarlı değil (RESEND_API_KEY ve MAIL_FROM). Yeni siparişleri bu panelden takip edin; menüde onay bekleyen sipariş sayısı görünür."
            }
          >
            <Field label="Bildirim e-postası">
              {(id) => <TextInput id={id} type="email" value={v.orderNotifyEmail} onChange={(e) => set("orderNotifyEmail", e.target.value)} disabled={!mailEnabled} />}
            </Field>
          </Card>
        </div>
      )}

      {tab === "yasal" && (
        <div className="space-y-6">
          <Card
            title="Satıcı bilgileri"
            description="Sitenin altında ve ön bilgilendirme formu / mesafeli satış sözleşmesinde kullanılır. Bilgileri resmi belgelerinizden aynen girin. Boş alanlar gösterilmez."
          >
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Satıcı unvanı / ad soyad" hint="Vergi levhasındaki gibi.">{(id) => <TextInput id={id} value={v.sellerName} maxLength={160} onChange={(e) => set("sellerName", e.target.value)} />}</Field>
              <Field label="İletişim e-postası">{(id) => <TextInput id={id} type="email" value={v.contactEmail} onChange={(e) => set("contactEmail", e.target.value)} />}</Field>
              <Field label="Vergi dairesi">{(id) => <TextInput id={id} value={v.taxOffice} maxLength={80} onChange={(e) => set("taxOffice", e.target.value)} />}</Field>
              <Field label="Vergi / T.C. kimlik no">{(id) => <TextInput id={id} value={v.taxNumber} maxLength={20} onChange={(e) => set("taxNumber", e.target.value)} />}</Field>
              <Field label="Açık adres" hint="Mahalle, cadde/sokak, no, ilçe / il." className="md:col-span-2">
                {(id) => <TextArea id={id} rows={2} value={v.sellerAddress} maxLength={300} onChange={(e) => set("sellerAddress", e.target.value)} />}
              </Field>
              <Field label="Oda sicil no">{(id) => <TextInput id={id} value={v.chamberRegistryNo} maxLength={60} onChange={(e) => set("chamberRegistryNo", e.target.value)} />}</Field>
              <Field label="Gıda işletme kayıt no">{(id) => <TextInput id={id} value={v.foodRegistrationNo} maxLength={60} onChange={(e) => set("foodRegistrationNo", e.target.value)} />}</Field>
              <Field label="ETBİS kayıt no">{(id) => <TextInput id={id} value={v.etbisNo} maxLength={60} onChange={(e) => set("etbisNo", e.target.value)} />}</Field>
              <Field label="ETBİS doğrulama bağlantısı" hint="ETBİS’in verdiği https:// bağlantısı (varsa).">
                {(id) => <TextInput id={id} type="url" value={v.etbisUrl} onChange={(e) => set("etbisUrl", e.target.value)} />}
              </Field>
            </div>
            <p className="mt-4 text-sm text-ink-600">
              Telefon ve WhatsApp “İletişim” sekmesinden alınır. Sözleşme ve politika metinleri için{" "}
              <Link href="/admin/yasal" className="font-semibold underline">
                Yasal Metinler
              </Link>{" "}
              sayfasını kullanın.
            </p>
          </Card>
          <Card
            title="Google Analytics"
            description="İsteğe bağlı. Kimlik girilirse sitede çerez bandı görünür; analiz kodu yalnızca ziyaretçi “Kabul et” derse yüklenir. Boşsa hiçbir izleme kodu çalışmaz."
          >
            <Field label="Ölçüm kimliği" hint="G-XXXXXXXXXX">
              {(id) => <TextInput id={id} value={v.gaMeasurementId} placeholder="G-…" onChange={(e) => set("gaMeasurementId", e.target.value)} />}
            </Field>
          </Card>
        </div>
      )}

      {tab === "logo" && (
        <Card title="Logo" description="Sitenin üstünde ve en altında yuvarlak rozet, yanında “Keyfi Kapıda” yazısı ve altında küçük bir satır görünür.">
          <div className="grid gap-5">
            <Field label="Marka adının altındaki küçük yazı" hint="Boş bırakılırsa: Keyf-i Kuruyemiş · Konya">
              {(id) => <TextInput id={id} value={v.brandTagline} maxLength={60} placeholder="Keyf-i Kuruyemiş · Konya" onChange={(e) => set("brandTagline", e.target.value)} />}
            </Field>
            <div>
              <SingleImagePicker value={v.logo} onChange={(img) => set("logo", img)} media={media} label="Rozet görseli (isteğe bağlı)" />
              <p className="mt-1 text-xs text-ink-600">Boş bırakılırsa mağazanın yuvarlak rozet logosu kullanılır. Değiştirmek isterseniz kare, şeffaf arka planlı bir PNG yükleyin (en az 512×512 px).</p>
            </div>
          </div>
        </Card>
      )}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:left-64">
        <div className="mx-auto flex max-w-6xl justify-end">
          <button type="submit" className={btn.primary} disabled={pending}>
            <Save className="h-4 w-4" /> {pending ? "Kaydediliyor…" : "Tümünü kaydet"}
          </button>
        </div>
      </div>
    </form>
  );
}

function ReadinessCard({ readiness, v }: { readiness: OrderReadiness; v: SettingsValues }) {
  const items = [
    { label: "Online sipariş açık", ok: v.ordersEnabled },
    { label: "En az bir ödeme yöntemi", ok: v.cashOnDelivery || v.cardOnDelivery },
    { label: `Teslimat bölgesi (${readiness.zones} aktif)`, ok: readiness.zones > 0, href: "/admin/teslimat" },
    { label: `Teslimat saat aralığı (${readiness.slots} aktif)`, ok: readiness.slots > 0, href: "/admin/teslimat" },
    ...readiness.docs.map((d) => ({ label: d.title, ok: d.ok, href: "/admin/yasal" })),
    { label: "Satıcı unvanı ve açık adres (Yasal bilgiler)", ok: !!(v.sellerName.trim() && v.sellerAddress.trim()) },
  ];
  const ready = items.every((i) => i.ok);
  return (
    <Card
      title={ready ? "Sitede sipariş alınıyor" : "Sipariş almak için eksikler var"}
      description={ready ? "Tüm koşullar tamam. Müşteriler sepete ekleyip sipariş verebilir." : "Aşağıdakilerin hepsi tamamlanana kadar sitede “Sepete Ekle” görünmez; WhatsApp ile sipariş devam eder."}
    >
      <ul className="grid gap-2 sm:grid-cols-2">
        {items.map((i) => (
          <li key={i.label} className="flex items-center gap-2 text-sm">
            {i.ok ? <CheckCircle2 className="h-4 w-4 shrink-0 text-success" /> : <XCircle className="h-4 w-4 shrink-0 text-error" />}
            {i.href && !i.ok ? (
              <Link href={i.href} className="underline underline-offset-2">
                {i.label}
              </Link>
            ) : (
              i.label
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

export interface HeroSlideValue {
  image: { src: string; alt: string } | null;
  mobileImage: { src: string; alt: string } | null;
  title: string;
  text: string;
  ctaLabel: string;
  ctaHref: string;
}

const LINK_SUGGESTIONS = [
  { href: "/urunler", label: "Tüm ürünler" },
  { href: "/hediye", label: "Hediye ve Özel Gün" },
  { href: "/kampanyalar", label: "Kampanyalar" },
  { href: "/kategori/paketler", label: "Keyif Paketleri" },
];

/** Extra hero slides (2nd, 3rd …): image, title, text and an optional button. */
function HeroSlidesEditor({ value, onChange, media }: { value: HeroSlideValue[]; onChange: (v: HeroSlideValue[]) => void; media: MediaItem[] }) {
  const upd = (i: number, patch: Partial<HeroSlideValue>) => onChange(value.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <Card
      title={`Ek slaytlar (${value.length}/5)`}
      description="Karşılama alanında 1. slayttan sonra gösterilir; 7 saniyede bir geçer, telefonda kaydırılabilir. Görseli geniş ve sol tarafı sade olan fotoğraflar seçin; yazı solda durur."
      actions={
        value.length < 5 && (
          <button type="button" className={btn.secondary} onClick={() => onChange([...value, { image: null, mobileImage: null, title: "", text: "", ctaLabel: "", ctaHref: "" }])}>
            <Plus className="h-4 w-4" /> Slayt ekle
          </button>
        )
      }
    >
      {value.length === 0 ? (
        <p className="py-4 text-center text-sm text-ink-600">Ek slayt yok; karşılama alanı tek görsel olarak gösteriliyor.</p>
      ) : (
        <ol className="space-y-4">
          {value.map((s, i) => (
            <li key={i} className="rounded-lg border border-line p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <b className="text-sm text-forest-900">{i + 2}. slayt</b>
                <div className="flex">
                  <button type="button" className={btn.ghost} onClick={() => move(i, -1)} disabled={i === 0} aria-label={`${i + 2}. slaytı yukarı taşı`}>
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button type="button" className={btn.ghost} onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label={`${i + 2}. slaytı aşağı taşı`}>
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button type="button" className={`${btn.ghost} text-error`} onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={`${i + 2}. slaytı sil`}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="md:col-span-2">
                  <SlideImages desktop={s.image} mobile={s.mobileImage} onDesktop={(img) => upd(i, { image: img })} onMobile={(img) => upd(i, { mobileImage: img })} media={media} />
                </div>
                <Field label="Başlık" className="md:col-span-2">
                  {(id) => <TextInput id={id} value={s.title} onChange={(e) => upd(i, { title: e.target.value })} maxLength={80} placeholder="Örn. Bayram paketleri hazır" />}
                </Field>
                <Field label="Metin" className="md:col-span-2">
                  {(id) => <TextArea id={id} value={s.text} onChange={(e) => upd(i, { text: e.target.value })} maxLength={300} />}
                </Field>
                <Field label="Düğme yazısı" hint="Boş: “Ürünleri Keşfet”">
                  {(id) => <TextInput id={id} value={s.ctaLabel} onChange={(e) => upd(i, { ctaLabel: e.target.value })} maxLength={30} placeholder="Ürünleri Keşfet" />}
                </Field>
                <Field label="Düğme bağlantısı" hint="Boş: /urunler">
                  {(id) => (
                    <>
                      <TextInput id={id} value={s.ctaHref} onChange={(e) => upd(i, { ctaHref: e.target.value })} maxLength={300} placeholder="/urunler" list={`hero-links-${i}`} />
                      <datalist id={`hero-links-${i}`}>
                        {LINK_SUGGESTIONS.map((l) => (
                          <option key={l.href} value={l.href}>
                            {l.label}
                          </option>
                        ))}
                      </datalist>
                    </>
                  )}
                </Field>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

type Img = { src: string; alt: string } | null;

/** Separate desktop (wide) and phone (square/portrait) pictures for one slide. */
function SlideImages({ desktop, mobile, onDesktop, onMobile, media }: { desktop: Img; mobile: Img; onDesktop: (v: Img) => void; onMobile: (v: Img) => void; media: MediaItem[] }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div>
        <SingleImagePicker value={desktop} onChange={onDesktop} media={media} label="Masaüstü görseli" />
        <p className="mt-1 text-xs text-ink-600">Geniş/yatay, örn. 1920×800 px. Yazı solda durur; sol tarafı sade fotoğraflar seçin.</p>
      </div>
      <div>
        <SingleImagePicker value={mobile} onChange={onMobile} media={media} label="Telefon görseli (isteğe bağlı)" />
        <p className="mt-1 text-xs text-ink-600">Karşılama alanı yalnızca hiç fırsat kartı yokken gösterilir; fırsat kartı varsa ana sayfanın en üstünde fırsat afişleri görünür. <b>Standart ölçü: 1080 × 1350 px (dikey).</b> Ürün ortada olsun, kenarlarda boşluk bırakın (ekrana göre üstten/alttan ya da yanlardan biraz kırpılabilir). Görselin üzerine yazı, fiyat veya logo koymayın. Boş bırakılırsa masaüstü görseli telefona sığacak şekilde kırpılır.</p>
      </div>
    </div>
  );
}

export interface DealCardValue {
  product: string;
  variant: string;
  image: Img;
}

export interface DealProductOption {
  slug: string;
  name: string;
  image: string | null;
  variants: {
    label: string;
    /** Price today (sale price while a sale runs) */
    priceTry: number | null;
    /** Normal price while a sale runs */
    regularTry: number | null;
    available: boolean;
    /** Normal price as stored */
    basePrice: number | null;
    /** Stored sale, including upcoming or ended ones */
    sale: { price: number; startsAt: string | null; endsAt: string | null } | null;
  }[];
}

const tl = (n: number) => new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n) + " TL";

/** Sale price + dates of one gram option, saved straight to the product. */
function DealSale({ slug, productName, v }: { slug: string; productName: string; v: DealProductOption["variants"][number] }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [price, setPrice] = useState(v.sale ? String(v.sale.price).replace(".", ",") : "");
  const [from, setFrom] = useState(dayInputFromIso(v.sale?.startsAt));
  const [to, setTo] = useState(dayInputFromIso(v.sale?.endsAt, true));
  const n = toMoney(price);
  const pct = n != null && !Number.isNaN(n) && n > 0 && v.basePrice != null && n < v.basePrice ? discountPercent(n, v.basePrice) : null;
  const run = (sale: Parameters<typeof setDealSaleAction>[2]) =>
    start(async () => {
      const r = await setDealSaleAction(slug, v.label, sale);
      if (!r.ok) return toast("error", r.error);
      toast("ok", r.message ?? "Kaydedildi.");
      if (!sale) {
        setPrice("");
        setFrom("");
        setTo("");
      }
      router.refresh();
    });
  const save = () => {
    if (n == null || Number.isNaN(n) || n <= 0) return toast("error", "İndirimli fiyatı rakamla girin (örn. 749,90).");
    if (v.basePrice != null && n >= v.basePrice) return toast("error", `İndirimli fiyat normal fiyattan (${tl(v.basePrice)}) düşük olmalı.`);
    if (from && to && to < from) return toast("error", "Son gün, ilk günden önce olamaz.");
    run({ price: n, startsAt: from ? isoFromDayInput(from) : null, endsAt: to ? isoFromDayInput(to, true) : null });
  };
  return (
    <fieldset className="rounded-lg border border-gold-400/50 bg-gold-200/20 p-3 md:col-span-2">
      <legend className="px-1 text-sm font-bold text-forest-900">
        İndirim · {productName} {v.label}
      </legend>
      <div className="grid gap-3 sm:grid-cols-4">
        <p className="text-sm">
          <span className="block text-xs font-semibold text-ink-900">Normal fiyat</span>
          <span className="mt-1 block py-2 font-bold">{tl(v.basePrice!)}</span>
        </p>
        <label className="text-xs font-semibold text-ink-900">
          İndirimli fiyat (₺) {pct != null && <span className="font-bold text-gold-600">%{pct} indirim</span>}
          <TextInput value={price} inputMode="decimal" onChange={(e) => setPrice(e.target.value)} placeholder="örn. 749,90" className="mt-1" />
        </label>
        <label className="text-xs font-semibold text-ink-900">
          İlk gün <span className="font-normal text-ink-600">(boş = hemen)</span>
          <TextInput type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="mt-1" />
        </label>
        <label className="text-xs font-semibold text-ink-900">
          Son gün <span className="font-normal text-ink-600">(boş = süresiz)</span>
          <TextInput type="date" value={to} onChange={(e) => setTo(e.target.value)} className="mt-1" />
        </label>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className={btn.primary} disabled={pending} onClick={save}>
          <Save className="h-4 w-4" /> İndirimi kaydet
        </button>
        {v.sale && (
          <button type="button" className={btn.secondary} disabled={pending} onClick={() => run(null)}>
            İndirimi kaldır
          </button>
        )}
        <span className="text-xs text-ink-600">Fiyat hemen geçerli olur: sitede, ürün sayfasında ve sepette.</span>
      </div>
    </fieldset>
  );
}

/** Deal cards: pick a product and gram option; price and discount are read from the product. */
function DealCardsEditor({ value, onChange, media, products }: { value: DealCardValue[]; onChange: (v: DealCardValue[]) => void; media: MediaItem[]; products: DealProductOption[] }) {
  const upd = (i: number, patch: Partial<DealCardValue>) => onChange(value.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <Card
      title={`Fırsat kartları (${value.length}/8)`}
      description="Ana sayfanın en üstündeki geniş fırsat afişleri: koyu yeşil zemin, solda ürün adı ve fiyat, sağda fotoğraf; birkaç saniyede bir kendiliğinden kayar, parmakla da kaydırılır. İndirimli fiyat girilen kartta kırmızı “% İndirim” rozeti çıkar. Her kart için ürünü ve gramajı seçin, indirimli fiyatı ve tarihleri hemen altından girin. Kart ekleyip çıkardıktan veya ürün değiştirdikten sonra sağ alttaki “Tümünü kaydet”e basın; indirim ise kendi düğmesiyle hemen kaydedilir."
      actions={
        value.length < 8 && (
          <button type="button" className={btn.secondary} onClick={() => onChange([...value, { product: "", variant: "", image: null }])}>
            <Plus className="h-4 w-4" /> Kart ekle
          </button>
        )
      }
    >
      {value.length === 0 ? (
        <p className="py-4 text-center text-sm text-ink-600">Fırsat kartı yok; karşılama alanı her ekranda slayt olarak gösteriliyor.</p>
      ) : (
        <ol className="space-y-4">
          {value.map((d, i) => {
            const p = products.find((x) => x.slug === d.product);
            const v = p?.variants.find((x) => x.label === d.variant) ?? p?.variants.find((x) => x.available && x.priceTry != null);
            return (
              <li key={i} className="rounded-lg border border-line p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <b className="text-sm text-forest-900">{i + 1}. kart</b>
                  <div className="flex">
                    <button type="button" className={btn.ghost} onClick={() => move(i, -1)} disabled={i === 0} aria-label={`${i + 1}. kartı yukarı taşı`}>
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button type="button" className={btn.ghost} onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label={`${i + 1}. kartı aşağı taşı`}>
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button type="button" className={`${btn.ghost} text-error`} onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={`${i + 1}. kartı sil`}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Ürün">
                    {(id) => (
                      <Select id={id} value={d.product} onChange={(e) => upd(i, { product: e.target.value, variant: "" })}>
                        <option value="">Ürün seçin…</option>
                        {products.map((x) => (
                          <option key={x.slug} value={x.slug}>
                            {x.name}
                          </option>
                        ))}
                      </Select>
                    )}
                  </Field>
                  <Field label="Gramaj" hint="Sepete bu gramaj eklenir.">
                    {(id) => (
                      <Select id={id} value={d.variant || v?.label || ""} onChange={(e) => upd(i, { variant: e.target.value })} disabled={!p}>
                        {(p?.variants ?? []).map((x) => (
                          <option key={x.label} value={x.label}>
                            {x.label}
                            {x.priceTry != null ? ` · ${tl(x.priceTry)}` : " · fiyat yok"}
                            {x.regularTry != null ? ` (indirimde, normali ${tl(x.regularTry)})` : ""}
                          </option>
                        ))}
                      </Select>
                    )}
                  </Field>
                  {p && v && (
                    <p className="text-sm md:col-span-2">
                      Kartta görünecek:{" "}
                      {v.priceTry == null ? (
                        <b className="text-error">Bu gramajın fiyatı yok; kart gösterilmez.</b>
                      ) : !v.available ? (
                        <b className="text-error">Bu gramaj stokta yok; kart gösterilmez.</b>
                      ) : (
                        <>
                          <b>{tl(v.priceTry)}</b>
                          {v.regularTry != null ? (
                            <>
                              {" "}
                              <s className="text-ink-600">{tl(v.regularTry)}</s> <b className="text-gold-600">%{Math.round((1 - v.priceTry / v.regularTry) * 100)} indirim</b>
                            </>
                          ) : (
                            <span className="text-ink-600"> (şu an indirim yok)</span>
                          )}
                        </>
                      )}
                    </p>
                  )}
                  {p && v && v.basePrice != null && <DealSale key={`${p.slug}|${v.label}`} slug={p.slug} productName={p.name} v={v} />}
                  <div className="md:col-span-2">
                    <SingleImagePicker value={d.image} onChange={(img) => upd(i, { image: img })} media={media} label="Kart görseli (isteğe bağlı)" />
                    <p className="mt-1 text-xs text-ink-600">
                      <b>Standart ölçü: 1200 × 800 px (yatay).</b> Fotoğraf afişin sağ yarısını doldurur; ürün ortada olsun, kenarlarda boşluk bırakın (masaüstünde üstten/alttan, telefonda yanlardan biraz kırpılır). Görselin üzerine yazı, fiyat veya logo koymayın — ad ve fiyatı site yazar. Boş bırakılırsa ürünün ilk fotoğrafı kullanılır.
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}
