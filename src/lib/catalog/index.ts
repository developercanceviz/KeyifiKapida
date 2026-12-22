// Server-side catalog access (Prisma). Client components must import from ./query and ./types.
import type { MediaKind } from "./media";
import { effectivePrice } from "./pricing";
import { cache } from "react";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { CATEGORY_ICONS, type Category, type CategoryIcon, type Product, type ProductStatus } from "./types";

export * from "./types";
export * from "./query";

const productInclude = {
  category: true,
  variants: { orderBy: { sortOrder: "asc" } },
  images: { orderBy: { sortOrder: "asc" } },
} satisfies Prisma.ProductInclude;

type ProductRow = Prisma.ProductGetPayload<{ include: typeof productInclude }>;
type CategoryRow = Prisma.CategoryGetPayload<object>;

const asIcon = (v: string): CategoryIcon => (CATEGORY_ICONS.includes(v as CategoryIcon) ? (v as CategoryIcon) : "nut");
const statusMap: Record<string, ProductStatus> = { AVAILABLE: "available", ENQUIRY: "enquiry", UNAVAILABLE: "unavailable" };

export function toCategory(c: CategoryRow): Category {
  return {
    id: c.id,
    slug: c.slug,
    name: c.name,
    intro: c.intro,
    icon: asIcon(c.icon),
    image: c.imageUrl ? { src: c.imageUrl, alt: c.imageAlt ?? "" } : undefined,
    sortOrder: c.sortOrder,
    showOnHome: c.showOnHome,
  };
}

export function toProduct(p: ProductRow): Product {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    category: p.category.slug,
    categoryName: p.category.name,
    categoryIcon: asIcon(p.category.icon),
    categorySort: p.category.sortOrder,
    summary: p.summary,
    kind: p.kind ?? undefined,
    variants: p.variants.map((v) => {
      const e = effectivePrice({
        priceTry: v.priceTry == null ? null : Number(v.priceTry),
        salePriceTry: v.salePriceTry == null ? null : Number(v.salePriceTry),
        saleStartsAt: v.saleStartsAt,
        saleEndsAt: v.saleEndsAt,
      });
      return {
        label: v.label,
        available: v.available,
        priceTry: e.price ?? undefined,
        ...(e.regular != null && { regularTry: e.regular, saleStartsAt: e.startsAt, saleEndsAt: e.endsAt }),
      };
    }),
    // Cards, cart and banners use photos only; the product page gallery also shows videos.
    images: p.images.filter((i) => i.kind === "image").map((i) => ({ src: i.url, alt: i.alt })),
    media: p.images.map((i) => ({ type: i.kind as MediaKind, src: i.url, alt: i.alt, poster: i.poster ?? undefined })),
    ingredients: p.ingredients ?? undefined,
    allergens: p.allergens ?? undefined,
    storage: p.storage ?? undefined,
    status: statusMap[p.status] ?? "enquiry",
    featured: p.featured,
    giftable: p.giftable,
    freshRoasted: p.freshRoasted,
    isSample: p.isSample,
  };
}

const publicProductWhere = { published: true, category: { isActive: true } } satisfies Prisma.ProductWhereInput;

export const getCategories = cache(async (): Promise<Category[]> => {
  const rows = await prisma.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } });
  return rows.map(toCategory);
});

export async function getCategory(slug: string): Promise<Category | undefined> {
  return (await getCategories()).find((c) => c.slug === slug);
}

/** Average rating and count of published reviews per product id. */
const getRatings = cache(async (): Promise<Map<string, { avg: number; count: number }>> => {
  const rows = await prisma.productReview.groupBy({ by: ["productId"], where: { isPublished: true }, _avg: { rating: true }, _count: { _all: true } });
  return new Map(rows.map((r) => [r.productId, { avg: Math.round((r._avg.rating ?? 0) * 10) / 10, count: r._count._all }]));
});

const withRating = (p: Product, ratings: Map<string, { avg: number; count: number }>): Product => {
  const r = ratings.get(p.id);
  return r ? { ...p, rating: r } : p;
};

export const getProducts = cache(async (): Promise<Product[]> => {
  const [rows, ratings] = await Promise.all([
    prisma.product.findMany({
      where: publicProductWhere,
      include: productInclude,
      orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }, { name: "asc" }],
    }),
    getRatings(),
  ]);
  return rows.map((r) => withRating(toProduct(r), ratings));
});

export async function getProduct(slug: string): Promise<Product | undefined> {
  const [row, ratings] = await Promise.all([prisma.product.findFirst({ where: { slug, ...publicProductWhere }, include: productInclude }), getRatings()]);
  return row ? withRating(toProduct(row), ratings) : undefined;
}

export async function getFeaturedProducts(limit = 4): Promise<Product[]> {
  return (await getProducts()).filter((p) => p.featured && p.status !== "unavailable").slice(0, limit);
}

/** Home page rows: categories marked "show on home", each with its featured products first. Empty categories are skipped. */
export async function getHomeCategorySections(perCategory = 3): Promise<{ category: Category; products: Product[] }[]> {
  const [cats, products] = await Promise.all([getCategories(), getProducts()]);
  return cats
    .filter((c) => c.showOnHome)
    .map((category) => {
      const inCat = products.filter((p) => p.category === category.slug && p.status !== "unavailable");
      return { category, products: [...inCat.filter((p) => p.featured), ...inCat.filter((p) => !p.featured)].slice(0, perCategory) };
    })
    .filter((s) => s.products.length > 0);
}

export async function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  const all = (await getProducts()).filter((p) => p.slug !== product.slug && p.status !== "unavailable");
  return [...all.filter((p) => p.category === product.category), ...all.filter((p) => p.category !== product.category)].slice(0, limit);
}
