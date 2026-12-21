"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import { saveSettingsAction } from "@/app/admin/actions";
import { ImagePicker, SingleImagePicker, type MediaItem } from "./ImagePicker";
import { Card, Field, TextArea, TextInput, Toggle, btn, useToast } from "./ui";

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
  aboutStory: string[];
  shopPhotos: { src: string; alt: string }[];
  announcementText: string;
  announcementActive: boolean;
  privacyUpdated: string;
  privacySections: { heading: string; body: string[] }[];
  logo: { src: string; alt: string } | null;
  ordersEnabled: boolean;
  cashOnDelivery: boolean;
  cardOnDelivery: boolean;
  deliveryFee: string;
  freeDeliveryThreshold: string;
  minOrderAmount: string;
  deliveryAreaNote: string;
  orderNotifyEmail: string;
  salesTermsUpdated: string;
  salesTermsSections: Section[];
}

type Section = { heading: string; body: string[] };

/** "45,50" / "45.50" / "" → number | null */
const toMoney = (v: string): number | null => {
  const t = v.trim().replace(/\s/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".");
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
};
const cleanSections = (l: Section[]) =>
  l.map((s) => ({ heading: s.heading.trim(), body: s.body.map((b) => b.trim()).filter(Boolean) })).filter((s) => s.heading && s.body.length);

const TABS = [
  { id: "iletisim", label: "İletişim" },
  { id: "konum", label: "Adres ve saatler" },
  { id: "anasayfa", label: "Ana sayfa" },
  { id: "hakkimizda", label: "Hakkımızda" },
  { id: "duyuru", label: "Duyuru" },
  { id: "siparis", label: "Sipariş ve teslimat" },
  { id: "satis", label: "Satış koşulları" },
  { id: "gizlilik", label: "Gizlilik" },
  { id: "logo", label: "Logo" },
] as const;

export function SettingsForm({ initial, media, mailEnabled }: { initial: SettingsValues; media: MediaItem[]; mailEnabled: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("iletisim");
  const [v, setV] = useState(initial);
  const set = <K extends keyof SettingsValues>(k: K, val: SettingsValues[K]) => setV((s) => ({ ...s, [k]: val }));

  const save = () =>
    start(async () => {
      const money = { deliveryFee: toMoney(v.deliveryFee), freeDeliveryThreshold: toMoney(v.freeDeliveryThreshold), minOrderAmount: toMoney(v.minOrderAmount) };
      if (Object.values(money).some((n) => Number.isNaN(n))) {
        setTab("siparis");
        return toast("error", "Tutarları yalnızca rakamla girin (örn. 50 veya 49,90).");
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
        orderNotifyEmail: v.orderNotifyEmail,
        salesTermsUpdated: v.salesTermsUpdated,
        salesTermsSections: cleanSections(v.salesTermsSections),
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
        aboutStory: v.aboutStory.map((p) => p.trim()).filter(Boolean),
        shopPhotos: v.shopPhotos,
        announcementText: v.announcementText,
        announcementActive: v.announcementActive,
        privacyUpdated: v.privacyUpdated,
        privacySections: cleanSections(v.privacySections),
        logoUrl: v.logo?.src ?? null,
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
        </div>
      )}

      {tab === "anasayfa" && (
        <Card title="Ana sayfa karşılama alanı">
          <div className="grid gap-4">
            <Field label="Başlık">{(id) => <TextInput id={id} value={v.heroHeadline} onChange={(e) => set("heroHeadline", e.target.value)} maxLength={80} required />}</Field>
            <Field label="Alt metin">{(id) => <TextArea id={id} value={v.heroSubtitle} onChange={(e) => set("heroSubtitle", e.target.value)} maxLength={300} />}</Field>
            <SingleImagePicker value={v.heroImage} onChange={(img) => set("heroImage", img)} media={media} label="Karşılama görseli (geniş, sol tarafı koyu tercih edilir)" />
          </div>
        </Card>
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

      {tab === "gizlilik" && (
        <Card title="Gizlilik politikası / KVKK metni" description="Hukuki metin mağaza veya hukuk danışmanı tarafından onaylanmalıdır. Metin eklenene kadar sayfa arama motorlarına kapalıdır.">
          <Field label="Son güncelleme tarihi" hint="Örn. 17 Aralık 2026">
            {(id) => <TextInput id={id} value={v.privacyUpdated} onChange={(e) => set("privacyUpdated", e.target.value)} />}
          </Field>
          <SectionsEditor value={v.privacySections} onChange={(x) => set("privacySections", x)} />
        </Card>
      )}

      {tab === "siparis" && (
        <div className="space-y-6">
          <Card title="Online sipariş" description="Sepet ve sipariş özelliği. Ödeme yalnızca teslimatta alınır; online ödeme yoktur.">
            <div className="grid gap-4">
              <Toggle checked={v.ordersEnabled} onChange={(x) => set("ordersEnabled", x)} label="Online siparişi aç" hint="Kapalıyken sepet ve “Sepete ekle” düğmeleri gizlenir; WhatsApp ile sipariş devam eder." />
              <Toggle checked={v.cashOnDelivery} onChange={(x) => set("cashOnDelivery", x)} label="Kapıda nakit ödeme" />
              <Toggle checked={v.cardOnDelivery} onChange={(x) => set("cardOnDelivery", x)} label="Kapıda kartla ödeme" hint="Kuryenizde POS cihazı varsa açın." />
            </div>
          </Card>
          <Card title="Teslimat" description="Boş bırakılan tutarlar sitede gösterilmez; teslimat ücreti boşsa “mağaza bildirecek” yazar.">
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="Teslimat ücreti (₺)" hint="Örn. 50 — ücretsizse 0 yazın.">
                {(id) => <TextInput id={id} inputMode="decimal" value={v.deliveryFee} onChange={(e) => set("deliveryFee", e.target.value)} />}
              </Field>
              <Field label="Ücretsiz teslimat alt limiti (₺)" hint="Bu tutar ve üzerinde teslimat ücretsiz.">
                {(id) => <TextInput id={id} inputMode="decimal" value={v.freeDeliveryThreshold} onChange={(e) => set("freeDeliveryThreshold", e.target.value)} />}
              </Field>
              <Field label="En az sipariş tutarı (₺)">{(id) => <TextInput id={id} inputMode="decimal" value={v.minOrderAmount} onChange={(e) => set("minOrderAmount", e.target.value)} />}</Field>
              <Field label="Teslimat bölgesi notu" hint="Sepet ve sipariş sayfasında gösterilir. Örn. “Konya merkez ilçelere teslimat yapılır.”" className="md:col-span-3">
                {(id) => <TextInput id={id} value={v.deliveryAreaNote} maxLength={300} onChange={(e) => set("deliveryAreaNote", e.target.value)} />}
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

      {tab === "satis" && (
        <Card
          title="Satış ve teslimat koşulları"
          description="Mesafeli satış / ön bilgilendirme, teslimat, iade ve cayma koşulları. Metin mağaza veya hukuk danışmanı tarafından hazırlanmalıdır. Metin eklendiğinde sipariş sırasında müşteriden onay istenir."
        >
          <Field label="Son güncelleme tarihi" hint="Örn. 21 Aralık 2026">
            {(id) => <TextInput id={id} value={v.salesTermsUpdated} onChange={(e) => set("salesTermsUpdated", e.target.value)} />}
          </Field>
          <SectionsEditor value={v.salesTermsSections} onChange={(x) => set("salesTermsSections", x)} />
        </Card>
      )}

      {tab === "logo" && (
        <Card title="Logo" description="Mağazanın gerçek logo dosyasını yükleyin (tercihen şeffaf arka planlı PNG/SVG’den dönüştürülmüş). Yüklenene kadar sitede yazılı marka adı gösterilir.">
          <SingleImagePicker value={v.logo} onChange={(img) => set("logo", img)} media={media} label="Logo dosyası" />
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

function SectionsEditor({ value, onChange }: { value: Section[]; onChange: (v: Section[]) => void }) {
  return (
    <>
      <div className="mt-4 space-y-4">
        {value.map((s, i) => (
          <div key={i} className="rounded-lg border border-line p-3">
            <div className="flex gap-2">
              <TextInput value={s.heading} placeholder="Bölüm başlığı" aria-label={`Bölüm ${i + 1} başlık`} onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, heading: e.target.value } : x)))} />
              <button type="button" className={`${btn.ghost} text-error`} aria-label="Bölümü sil" onClick={() => onChange(value.filter((_, j) => j !== i))}>
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <TextArea
              className="mt-2"
              rows={5}
              value={s.body.join("\n\n")}
              placeholder="Paragraflar arasında boş satır bırakın."
              aria-label={`Bölüm ${i + 1} metin`}
              onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, body: e.target.value.split(/\n\s*\n/) } : x)))}
            />
          </div>
        ))}
      </div>
      <button type="button" className={`${btn.secondary} mt-3`} onClick={() => onChange([...value, { heading: "", body: [""] }])}>
        <Plus className="h-4 w-4" /> Bölüm ekle
      </button>
    </>
  );
}
