import { getRawSettings } from "@/lib/admin/services";
import { listMediaItems } from "@/lib/admin/media";
import { SettingsForm, type SettingsValues } from "@/components/admin/SettingsForm";
import { PageTitle } from "@/components/admin/ui";
import { mailEnabled } from "@/lib/mail";

export const metadata = { title: "Mağaza Bilgileri" };

const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

export default async function StoreSettingsPage() {
  const [s, media] = await Promise.all([getRawSettings(), listMediaItems()]);
  const initial: SettingsValues = {
    whatsappNumber: s.whatsappNumber,
    whatsappDisplay: s.whatsappDisplay,
    phoneTel: s.phoneTel ?? "",
    phoneDisplay: s.phoneDisplay ?? "",
    instagramHandle: s.instagramHandle,
    instagramUrl: s.instagramUrl,
    addressNeighbourhood: s.addressNeighbourhood,
    addressDistrict: s.addressDistrict,
    addressCity: s.addressCity,
    addressStreet: s.addressStreet ?? "",
    mapUrl: s.mapUrl ?? "",
    mapEmbedUrl: s.mapEmbedUrl ?? "",
    openingHours: arr(s.openingHours),
    heroHeadline: s.heroHeadline,
    heroSubtitle: s.heroSubtitle,
    heroImage: s.heroImageUrl ? { src: s.heroImageUrl, alt: s.heroImageAlt ?? "" } : null,
    aboutStory: arr(s.aboutStory),
    shopPhotos: arr(s.shopPhotos),
    announcementText: s.announcementText ?? "",
    announcementActive: s.announcementActive,
    privacyUpdated: s.privacyUpdated ?? "",
    privacySections: arr(s.privacySections),
    logo: s.logoUrl ? { src: s.logoUrl, alt: "Keyf-i Kuruyemiş logosu" } : null,
    ordersEnabled: s.ordersEnabled,
    cashOnDelivery: s.cashOnDelivery,
    cardOnDelivery: s.cardOnDelivery,
    deliveryFee: s.deliveryFee?.toString() ?? "",
    freeDeliveryThreshold: s.freeDeliveryThreshold?.toString() ?? "",
    minOrderAmount: s.minOrderAmount?.toString() ?? "",
    deliveryAreaNote: s.deliveryAreaNote ?? "",
    orderNotifyEmail: s.orderNotifyEmail ?? "",
    salesTermsUpdated: s.salesTermsUpdated ?? "",
    salesTermsSections: arr(s.salesTermsSections),
  };
  return (
    <>
      <PageTitle title="Mağaza Bilgileri" description="İletişim, adres, çalışma saatleri, ana sayfa metinleri ve logo. Kaydettiğinizde site hemen güncellenir." />
      <SettingsForm initial={initial} media={media} mailEnabled={mailEnabled()} />
    </>
  );
}
