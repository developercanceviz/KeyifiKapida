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
  /** Owner-confirmed price in TRY; undefined → enquiry wording. */
  priceTry?: number;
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
  ingredients?: string;
  allergens?: string;
  storage?: string;
  status: ProductStatus;
  featured?: boolean;
  isSample: boolean;
}

export type SortKey = "onerilen" | "ad-artan" | "ad-azalan";

export interface CatalogQuery {
  q?: string;
  kategori?: string[];
  gramaj?: string[];
  cesit?: string[];
  sirala?: SortKey;
}
