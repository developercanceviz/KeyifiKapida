import { getRawSettings } from "@/lib/admin/services";
import { listMediaItems } from "@/lib/admin/media";
import { SettingsForm, type SettingsValues } from "@/components/admin/SettingsForm";
import { PageTitle } from "@/components/admin/ui";
import { mailEnabled } from "@/lib/mail";
import { listSlots, listZones } from "@/lib/delivery/service";
import { listLegalPages } from "@/lib/legal/service";
import { CHECKOUT_DOCS } from "@/lib/legal/pages";
import { prisma } from "@/lib/db";

export const metadata = { title: "Mağaza Bilgileri" };

const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

export default async function StoreSettingsPage() {
  const [s, media, zones, slots, legal, products] = await Promise.all([getRawSettings(), listMediaItems(), listZones(true), listSlots(true), listLegalPages(), prisma.product.findMany({ select: { slug: true, name: true }, orderBy: { name: "asc" } })]);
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
    logo: s.logoUrl ? { src: s.logoUrl, alt: "Keyf-i Kuruyemiş logosu" } : null,
    ordersEnabled: s.ordersEnabled,
    cashOnDelivery: s.cashOnDelivery,
    cardOnDelivery: s.cardOnDelivery,
    minOrderAmount: s.minOrderAmount?.toString() ?? "",
    deliveryAreaNote: s.deliveryAreaNote ?? "",
    orderNotifyEmail: s.orderNotifyEmail ?? "",
    sellerName: s.sellerName ?? "",
    taxOffice: s.taxOffice ?? "",
    taxNumber: s.taxNumber ?? "",
    sellerAddress: s.sellerAddress ?? "",
    contactEmail: s.contactEmail ?? "",
    chamberRegistryNo: s.chamberRegistryNo ?? "",
    foodRegistrationNo: s.foodRegistrationNo ?? "",
    etbisNo: s.etbisNo ?? "",
    etbisUrl: s.etbisUrl ?? "",
    gaMeasurementId: s.gaMeasurementId ?? "",
    googleRating: s.googleRating ? s.googleRating.toString().replace(".", ",") : "",
    googleReviewCount: s.googleReviewCount?.toString() ?? "",
    googleMapsUrl: s.googleMapsUrl ?? "",
    moods: arr<{ title: string; image: string; products: string[] }>(s.moods),
  };
  const readiness = {
    zones: zones.length,
    slots: slots.length,
    docs: legal.filter((p) => CHECKOUT_DOCS.includes(p.slug as (typeof CHECKOUT_DOCS)[number])).map((p) => ({ title: p.title, ok: p.sections.length > 0 })),
  };
  return (
    <>
      <PageTitle title="Mağaza Bilgileri" description="İletişim, adres, çalışma saatleri, ana sayfa metinleri ve logo. Kaydettiğinizde site hemen güncellenir." />
      <SettingsForm initial={initial} media={media} mailEnabled={mailEnabled()} readiness={readiness} products={products} />
    </>
  );
}
