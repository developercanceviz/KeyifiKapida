// Store settings + editorial content from the database (singleton row id = 1).
import { cache } from "react";
import { prisma } from "@/lib/db";

export interface SiteSettings {
  whatsappNumber: string;
  whatsappDisplay: string;
  phone: { tel: string; display: string } | null;
  instagram: { handle: string; url: string };
  address: { neighbourhood: string; district: string; city: string; street: string | null };
  shortAddress: string;
  mapUrl: string | null;
  mapEmbedUrl: string | null;
  openingHours: { days: string; hours: string }[];
  hero: { headline: string; subtitle: string; image: { src: string; alt: string } | null };
  aboutStory: string[];
  shopPhotos: { src: string; alt: string }[];
  announcement: string | null;
  privacy: { updated: string | null; sections: { heading: string; body: string[] }[] };
  logo: { src: string; width: number; height: number } | null;
  orders: OrderSettings;
  salesTerms: { updated: string | null; sections: { heading: string; body: string[] }[] };
}

/** Online ordering (kapıda ödeme). Amounts in TRY; null = not set by the owner. */
export interface OrderSettings {
  enabled: boolean;
  cash: boolean;
  card: boolean;
  deliveryFee: number | null;
  freeDeliveryThreshold: number | null;
  minOrderAmount: number | null;
  deliveryAreaNote: string | null;
  hasTerms: boolean;
}

/** Client-safe subset passed to client components through SiteProvider. */
export interface PublicSiteInfo {
  whatsappNumber: string;
  whatsappDisplay: string;
  instagram: { handle: string; url: string };
  shortAddress: string;
  orders: OrderSettings;
}

const num = (v: { toString(): string } | null) => (v == null ? null : Number(v.toString()));

const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

export const getSettings = cache(async (): Promise<SiteSettings> => {
  const s = (await prisma.storeSettings.findUnique({ where: { id: 1 } })) ?? (await prisma.storeSettings.create({ data: { id: 1 } }));
  const shortAddress = `${s.addressNeighbourhood}, ${s.addressDistrict} / ${s.addressCity}`;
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
    hero: {
      headline: s.heroHeadline,
      subtitle: s.heroSubtitle,
      image: s.heroImageUrl ? { src: s.heroImageUrl, alt: s.heroImageAlt ?? "" } : null,
    },
    aboutStory: arr<string>(s.aboutStory).filter(Boolean),
    shopPhotos: arr<{ src: string; alt: string }>(s.shopPhotos).filter((p) => p?.src),
    announcement: s.announcementActive && s.announcementText ? s.announcementText : null,
    privacy: { updated: s.privacyUpdated, sections: arr<{ heading: string; body: string[] }>(s.privacySections) },
    logo: s.logoUrl && s.logoWidth && s.logoHeight ? { src: s.logoUrl, width: s.logoWidth, height: s.logoHeight } : null,
    orders: {
      // Ordering needs at least one payment method.
      enabled: s.ordersEnabled && (s.cashOnDelivery || s.cardOnDelivery),
      cash: s.cashOnDelivery,
      card: s.cardOnDelivery,
      deliveryFee: num(s.deliveryFee),
      freeDeliveryThreshold: num(s.freeDeliveryThreshold),
      minOrderAmount: num(s.minOrderAmount),
      deliveryAreaNote: s.deliveryAreaNote,
      hasTerms: arr(s.salesTermsSections).length > 0,
    },
    salesTerms: { updated: s.salesTermsUpdated, sections: arr<{ heading: string; body: string[] }>(s.salesTermsSections) },
  };
});

export function toPublicInfo(s: SiteSettings): PublicSiteInfo {
  return { whatsappNumber: s.whatsappNumber, whatsappDisplay: s.whatsappDisplay, instagram: s.instagram, shortAddress: s.shortAddress, orders: s.orders };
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
