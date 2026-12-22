import { getRawSettings } from "@/lib/admin/services";
import { listMediaItems } from "@/lib/admin/media";
import { SettingsForm, type DealCardValue, type DealProductOption, type HeroSlideValue, type SettingsValues } from "@/components/admin/SettingsForm";
import { getProducts } from "@/lib/catalog";
import { PageTitle } from "@/components/admin/ui";
import { mailEnabled } from "@/lib/mail";
import { listSlots, listZones } from "@/lib/delivery/service";
import { listLegalPages } from "@/lib/legal/service";
import { CHECKOUT_DOCS } from "@/lib/legal/pages";

export const metadata = { title: "Mağaza Bilgileri" };

const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

export default async function StoreSettingsPage() {
  const [s, media, zones, slots, legal, products] = await Promise.all([getRawSettings(), listMediaItems(), listZones(true), listSlots(true), listLegalPages(), getProducts()]);
  // Deal card picker: storefront view of each product (current price, sale, first photo)
  const dealProducts: DealProductOption[] = products.map((p) => ({
    slug: p.slug,
    name: p.name,
    image: p.images[0]?.src ?? null,
    variants: p.variants.map((v) => ({ label: v.label, priceTry: v.priceTry ?? null, regularTry: v.regularTry ?? null, available: v.available })),
  }));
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
    heroImageMobile: s.heroImageMobileUrl ? { src: s.heroImageMobileUrl, alt: s.heroImageAlt ?? "" } : null,
    dealCards: arr<DealCardValue>(s.dealCards).map((d) => ({ product: d.product ?? "", variant: d.variant ?? "", image: d.image ?? null })),
    heroSlides: (Array.isArray(s.heroSlides) ? (s.heroSlides as unknown as HeroSlideValue[]) : []).map((x) => ({
      image: x.image ?? null,
      mobileImage: x.mobileImage ?? null,
      title: x.title ?? "",
      text: x.text ?? "",
      ctaLabel: x.ctaLabel ?? "",
      ctaHref: x.ctaHref ?? "",
    })),
    aboutStory: arr(s.aboutStory),
    shopPhotos: arr(s.shopPhotos),
    announcementText: s.announcementText ?? "",
    announcementActive: s.announcementActive,
    logo: s.logoUrl ? { src: s.logoUrl, alt: "Keyfi Kapıda logosu" } : null,
    brandTagline: s.brandTagline ?? "",
    ordersEnabled: s.ordersEnabled,
    cashOnDelivery: s.cashOnDelivery,
    cardOnDelivery: s.cardOnDelivery,
    minOrderAmount: s.minOrderAmount?.toString() ?? "",
    deliveryAreaNote: s.deliveryAreaNote ?? "",
    pickupEnabled: s.pickupEnabled,
    pickupNote: s.pickupNote ?? "",
    giftWrapEnabled: s.giftWrapEnabled,
    giftWrapFee: s.giftWrapFee?.toString() ?? "",
    giftBannerEnabled: s.giftBannerEnabled,
    giftBannerTitle: s.giftBannerTitle ?? "",
    giftBannerText: s.giftBannerText ?? "",
    roastedTitle: s.roastedTitle ?? "",
    roastedText: s.roastedText ?? "",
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
    googleRating: s.googleRating != null ? String(Number(s.googleRating)).replace(".", ",") : "",
    googleReviewCount: s.googleReviewCount != null ? String(s.googleReviewCount) : "",
    googleMapsUrl: s.googleMapsUrl ?? "",
  };
  const readiness = {
    zones: zones.length,
    slots: slots.length,
    docs: legal.filter((p) => CHECKOUT_DOCS.includes(p.slug as (typeof CHECKOUT_DOCS)[number])).map((p) => ({ title: p.title, ok: p.sections.length > 0 })),
  };
  return (
    <>
      <PageTitle title="Mağaza Bilgileri" description="İletişim, adres, çalışma saatleri, ana sayfa metinleri ve logo. Kaydettiğinizde site hemen güncellenir." />
      <SettingsForm initial={initial} media={media} mailEnabled={mailEnabled()} readiness={readiness} products={dealProducts} />
    </>
  );
}
