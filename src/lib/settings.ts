// Store settings + editorial content from the database (singleton row id = 1).
import { cache } from "react";
import { prisma } from "@/lib/db";
import { CHECKOUT_DOCS, LEGAL_PAGES } from "@/lib/legal/pages";
import type { PublicZone, ZoneArea } from "@/lib/delivery/shared";

/** Extra home hero slide (admin → Mağaza Bilgileri → Ana sayfa). */
/** Deal card: a product + gram option; price/discount come from the product. */
export interface DealCardRef {
  product: string;
  variant: string;
  /** Optional photo instead of the product's first photo */
  image: { src: string; alt: string } | null;
}

export interface HeroSlide {
  image: { src: string; alt: string } | null;
  /** Phone version (square/portrait); falls back to image */
  mobileImage: { src: string; alt: string } | null;
  title: string;
  text: string;
  ctaLabel: string;
  ctaHref: string;
}

/** Home gift banner (admin → Mağaza Bilgileri → Ana sayfa). */
export interface GiftBanner {
  enabled: boolean;
  title: string | null;
  text: string | null;
}

export interface SiteSettings {
  giftBanner: GiftBanner;
  whatsappNumber: string;
  whatsappDisplay: string;
  phone: { tel: string; display: string } | null;
  instagram: { handle: string; url: string };
  address: { neighbourhood: string; district: string; city: string; street: string | null };
  shortAddress: string;
  mapUrl: string | null;
  mapEmbedUrl: string | null;
  openingHours: { days: string; hours: string }[];
  hero: { headline: string; subtitle: string; image: { src: string; alt: string } | null; mobileImage: { src: string; alt: string } | null };
  /** Deal cards picked in admin (resolved against products on the home page) */
  dealCards: DealCardRef[];
  /** Extra hero slides shown after the first one */
  /** Home "Taze kavrulmuş" section texts (null = defaults) */
  roasted: { title: string | null; text: string | null };
  heroSlides: HeroSlide[];
  aboutStory: string[];
  shopPhotos: { src: string; alt: string }[];
  announcement: string | null;
  logo: { src: string; width: number; height: number } | null;
  /** Line under the brand name (header/footer) */
  brandTagline: string;
  orders: OrderSettings;
  seller: SellerInfo;
  gaMeasurementId: string | null;
  google: GoogleRating | null;
  moods: Mood[];
  delivery: PublicDelivery;
  /** Legal pages that have text (slug → title), for footer links and the sitemap */
  legalPages: { slug: string; title: string }[];
}

/** Legal seller details (footer, contracts). null = not entered. */
export interface SellerInfo {
  name: string | null;
  taxOffice: string | null;
  taxNumber: string | null;
  address: string | null;
  email: string | null;
  chamberRegistryNo: string | null;
  foodRegistrationNo: string | null;
  etbisNo: string | null;
  etbisUrl: string | null;
}

/**
 * Online ordering (kapıda ödeme). Amounts in TRY; null = not set by the owner.
 * enabled is true only when everything needed to take an order is in place:
 * switch on, a payment method, a delivery zone, a delivery slot, the pre-information
 * form and distance sales contract texts, and the seller's name and address.
 */
export interface OrderSettings {
  enabled: boolean;
  cash: boolean;
  card: boolean;
  minOrderAmount: number | null;
  deliveryAreaNote: string | null;
  /** "Mağazadan teslim al" offered at checkout */
  pickup: { enabled: boolean; address: string; note: string | null; mapUrl: string | null };
  /** Gift wrap option; fee 0 = free */
  giftWrap: { enabled: boolean; fee: number };
}

/** Client-safe subset passed to client components through SiteProvider. */
export interface GoogleRating {
  rating: number;
  count: number;
  url: string;
}

/** Home "Bugün neyin keyfi?" chip: a picture and the products it shows. */
export interface Mood {
  title: string;
  image: string;
  products: string[];
}

/** Delivery areas for the address picker: open zones, plus areas listed as "not yet". */
export interface PublicDelivery {
  zones: PublicZone[];
  closed: ZoneArea[];
}

export interface PublicSiteInfo {
  whatsappNumber: string;
  whatsappDisplay: string;
  instagram: { handle: string; url: string };
  shortAddress: string;
  orders: OrderSettings;
  gaMeasurementId: string | null;
  google: GoogleRating | null;
  delivery: PublicDelivery;
}

const num = (v: { toString(): string } | null) => (v == null ? null : Number(v.toString()));

const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

export const getSettings = cache(async (): Promise<SiteSettings> => {
  const [found, zoneRows, slots, legal] = await Promise.all([
    prisma.storeSettings.findUnique({ where: { id: 1 } }),
    prisma.deliveryZone.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
    prisma.deliverySlot.count({ where: { isActive: true } }),
    prisma.legalPage.findMany({ select: { slug: true, title: true, sections: true } }),
  ]);
  const s = found ?? (await prisma.storeSettings.create({ data: { id: 1 } }));
  const legalPages = LEGAL_PAGES.filter((p) => arr(legal.find((l) => l.slug === p.slug)?.sections).length > 0).map((p) => ({ slug: p.slug, title: p.title }));
  const t = (v: string | null) => v?.trim() || null;
  const seller: SellerInfo = {
    name: t(s.sellerName),
    taxOffice: t(s.taxOffice),
    taxNumber: t(s.taxNumber),
    address: t(s.sellerAddress),
    email: t(s.contactEmail),
    chamberRegistryNo: t(s.chamberRegistryNo),
    foodRegistrationNo: t(s.foodRegistrationNo),
    etbisNo: t(s.etbisNo),
    etbisUrl: t(s.etbisUrl),
  };
  const ready =
    s.ordersEnabled &&
    (s.cashOnDelivery || s.cardOnDelivery) &&
    zoneRows.some((z) => z.isActive) &&
    slots > 0 &&
    CHECKOUT_DOCS.every((d) => legalPages.some((l) => l.slug === d)) &&
    !!seller.name &&
    !!seller.address;
  const shortAddress = s.addressStreet?.trim()
    ? `${s.addressNeighbourhood} ${s.addressStreet.trim()}, ${s.addressDistrict} / ${s.addressCity}`
    : `${s.addressNeighbourhood}, ${s.addressDistrict} / ${s.addressCity}`;
  const areas = (v: unknown): ZoneArea[] =>
    arr<ZoneArea>(v).filter((a) => a && typeof a.district === "string").map((a) => ({ district: a.district, neighbourhoods: arr<string>(a.neighbourhoods).filter((n) => typeof n === "string") }));
  const delivery: PublicDelivery = {
    zones: zoneRows
      .filter((z) => z.isActive)
      .map((z) => ({ id: z.id, name: z.name, fee: num(z.fee)!, minOrderAmount: num(z.minOrderAmount), freeDeliveryThreshold: num(z.freeDeliveryThreshold), areas: areas(z.areas) })),
    closed: zoneRows.filter((z) => !z.isActive).flatMap((z) => areas(z.areas)),
  };
  const rating = num(s.googleRating);
  return {
    whatsappNumber: s.whatsappNumber,
    whatsappDisplay: s.whatsappDisplay,
    phone: s.phoneTel && s.phoneDisplay ? { tel: s.phoneTel, display: s.phoneDisplay } : null,
    instagram: { handle: s.instagramHandle, url: s.instagramUrl },
    address: { neighbourhood: s.addressNeighbourhood, district: s.addressDistrict, city: s.addressCity, street: s.addressStreet },
    shortAddress,
    mapUrl: s.mapUrl,
    mapEmbedUrl: s.mapEmbedUrl,
    openingHours: arr<{ days: string; hours: string }>(s.openingHours).filter((h) => h?.days && h?.hours),
    heroSlides: arr<HeroSlide>(s.heroSlides)
      .filter((x) => x && typeof x.title === "string" && x.title.trim())
      .map((x) => ({
        image: x.image?.src ? { src: x.image.src, alt: x.image.alt ?? "" } : null,
        mobileImage: x.mobileImage?.src ? { src: x.mobileImage.src, alt: x.mobileImage.alt ?? "" } : null,
        title: x.title,
        text: x.text ?? "",
        ctaLabel: x.ctaLabel ?? "",
        ctaHref: x.ctaHref ?? "",
      })),
    hero: {
      headline: s.heroHeadline,
      subtitle: s.heroSubtitle,
      image: s.heroImageUrl ? { src: s.heroImageUrl, alt: s.heroImageAlt ?? "" } : null,
      mobileImage: s.heroImageMobileUrl ? { src: s.heroImageMobileUrl, alt: s.heroImageAlt ?? "" } : null,
    },
    dealCards: arr<DealCardRef>(s.dealCards)
      .filter((d) => d && typeof d.product === "string")
      .map((d) => ({ product: d.product, variant: typeof d.variant === "string" ? d.variant : "", image: d.image?.src ? { src: d.image.src, alt: d.image.alt ?? "" } : null })),
    aboutStory: arr<string>(s.aboutStory).filter(Boolean),
    shopPhotos: arr<{ src: string; alt: string }>(s.shopPhotos).filter((p) => p?.src),
    announcement: s.announcementActive && s.announcementText ? s.announcementText : null,
    logo: s.logoUrl && s.logoWidth && s.logoHeight ? { src: s.logoUrl, width: s.logoWidth, height: s.logoHeight } : null,
    brandTagline: s.brandTagline?.trim() || "Keyf-i Kuruyemiş · Konya",
    orders: {
      enabled: ready,
      cash: s.cashOnDelivery,
      card: s.cardOnDelivery,
      minOrderAmount: num(s.minOrderAmount),
      deliveryAreaNote: s.deliveryAreaNote,
      pickup: { enabled: s.pickupEnabled, address: shortAddress, note: t(s.pickupNote), mapUrl: t(s.mapUrl) ?? t(s.googleMapsUrl) },
      giftWrap: { enabled: s.giftWrapEnabled, fee: num(s.giftWrapFee) ?? 0 },
    },
    seller,
    gaMeasurementId: t(s.gaMeasurementId),
    google: rating && s.googleReviewCount ? { rating, count: s.googleReviewCount, url: t(s.googleMapsUrl) ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Keyf-i Kuruyemiş Karatay Konya")}` } : null,
    moods: arr<Mood>(s.moods).filter((m) => m?.title && Array.isArray(m.products)),
    giftBanner: { enabled: s.giftBannerEnabled, title: t(s.giftBannerTitle), text: t(s.giftBannerText) },
    roasted: { title: t(s.roastedTitle), text: t(s.roastedText) },
    delivery,
    legalPages,
  };
});

export function toPublicInfo(s: SiteSettings): PublicSiteInfo {
  return {
    whatsappNumber: s.whatsappNumber,
    whatsappDisplay: s.whatsappDisplay,
    instagram: s.instagram,
    shortAddress: s.shortAddress,
    orders: s.orders,
    gaMeasurementId: s.gaMeasurementId,
    google: s.google,
    delivery: s.delivery,
  };
}

export const FAQ_GROUPS: { id: string; title: string }[] = [
  { id: "siparis", title: "Sipariş" },
  { id: "urunler", title: "Ürünler" },
  { id: "teslimat", title: "Teslimat" },
  { id: "magaza", title: "Mağaza" },
];

export const getFaqGroups = cache(async (includeDrafts: boolean) => {
  const items = await prisma.faqItem.findMany({
    where: includeDrafts ? {} : { approved: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  return FAQ_GROUPS.map((g) => ({
    ...g,
    items: items.filter((i) => i.groupKey === g.id).map((i) => ({ q: i.question, a: i.answer, draft: !i.approved })),
  })).filter((g) => g.items.length > 0);
});

export async function getActiveCampaigns() {
  const now = new Date();
  return prisma.campaign.findMany({
    where: { published: true, startsAt: { lte: now }, endsAt: { gte: now } },
    orderBy: { startsAt: "asc" },
  });
}
