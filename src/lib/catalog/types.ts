import type { GalleryItem } from "./media";
// Client-safe DTOs shared by server pages, client components, admin and MCP.

export type CategoryIcon = "nut" | "coffee" | "dessert" | "leaf" | "cookie" | "candy";
export const CATEGORY_ICONS: CategoryIcon[] = ["nut", "coffee", "dessert", "leaf", "cookie", "candy"];

export interface Category {
  id: string;
  slug: string;
  name: string;
  intro: string;
  icon: CategoryIcon;
  image?: { src: string; alt: string };
  sortOrder: number;
  showOnHome: boolean;
}

export interface ProductVariant {
  label: string;
  available: boolean;
  /** Price charged now in TRY (the sale price while a sale runs); undefined → enquiry wording. */
  priceTry?: number;
  /** Regular price, only while a sale runs (shown struck through) */
  regularTry?: number;
  saleStartsAt?: string;
  saleEndsAt?: string;
}

export type ProductStatus = "available" | "enquiry" | "unavailable";

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: string;
  categoryName: string;
  categoryIcon: CategoryIcon;
  categorySort: number;
  summary: string;
  kind?: string;
  variants: ProductVariant[];
  images: { src: string; alt: string }[];
  /** Product page gallery in admin order: photos, uploaded videos and YouTube links */
  media?: GalleryItem[];
  ingredients?: string;
  allergens?: string;
  storage?: string;
  status: ProductStatus;
  featured?: boolean;
  /** Listed on the gift page */
  giftable?: boolean;
  /** Roasted in the shop (home "Taze kavrulmuş" section) */
  freshRoasted?: boolean;
  isSample: boolean;
  /** Published verified-buyer reviews */
  rating?: { avg: number; count: number };
}

/** Category slug whose products are sold as ready-made bundles ("Hazır keyif paketleri"). */
export const BUNDLE_CATEGORY = "paketler";
export const isBundle = (p: { category: string }) => p.category === BUNDLE_CATEGORY;

export type SortKey = "onerilen" | "fiyat-artan" | "fiyat-azalan" | "puan" | "ad-artan" | "ad-azalan";

export interface CatalogQuery {
  q?: string;
  kategori?: string[];
  gramaj?: string[];
  cesit?: string[];
  sirala?: SortKey;
}
