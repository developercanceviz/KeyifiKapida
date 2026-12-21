// Seed-only shapes (the app reads from the database).
export interface SeedCategory {
  slug: string;
  name: string;
  intro: string;
  icon: string;
  image?: { src: string; alt: string };
}
export interface SeedVariant {
  label: string;
  available: boolean;
  priceTry?: number;
}
export interface SeedProduct {
  slug: string;
  name: string;
  category: string;
  summary: string;
  kind?: string;
  variants: SeedVariant[];
  images: { src: string; alt: string }[];
  ingredients?: string;
  allergens?: string;
  storage?: string;
  status: "available" | "enquiry" | "unavailable";
  featured?: boolean;
  isSample: boolean;
}
