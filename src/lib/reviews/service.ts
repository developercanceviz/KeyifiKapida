/**
 * Product reviews from verified buyers, and "Gelince haber ver" stock alerts.
 * A review needs a delivered order that contained the product; one review per order and product.
 */
import { z } from "zod";
import { prisma } from "@/lib/db";
import { normalizePhone } from "@/lib/customer/auth";

export class ReviewError extends Error {}

/** "Ayşe Yılmaz" → "Ayşe Y." */
export function shortName(full: string): string {
  const [first, second] = full.trim().split(/\s+/);
  if (!first) return "Müşteri";
  return second ? `${first} ${second[0].toLocaleUpperCase("tr-TR")}.` : first;
}

export interface PublicReview {
  id: string;
  author: string;
  rating: number;
  text: string;
  date: string;
}

export async function productReviews(productId: string): Promise<PublicReview[]> {
  const rows = await prisma.productReview.findMany({ where: { productId, isPublished: true }, orderBy: { createdAt: "desc" }, take: 100 });
  return rows.map((r) => ({ id: r.id, author: r.authorName, rating: r.rating, text: r.text, date: r.createdAt.toISOString() }));
}

/** Products of a delivered order the buyer can still rate (for the order page). */
export async function reviewableProducts(orderId: string) {
  const o = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true, reviews: true } });
  if (!o || o.status !== "DELIVERED") return [];
  const seen = new Set<string>();
  return o.items
    .filter((i) => i.productId && !seen.has(i.productId) && seen.add(i.productId))
    .map((i) => {
      const r = o.reviews.find((x) => x.productId === i.productId);
      return { productId: i.productId!, slug: i.productSlug, name: i.productName, image: i.imageUrl, review: r ? { rating: r.rating, text: r.text } : null };
    });
}

export const reviewInput = z.object({
  productId: z.string().min(1).max(40),
  rating: z.number().int().min(1, "Yıldız seçin.").max(5),
  text: z.string().trim().max(600, "Yorum en fazla 600 karakter olabilir.").default(""),
});

/** The caller must already have checked that this buyer owns the order (account or tracking link). */
export async function submitReview(orderId: string, raw: z.input<typeof reviewInput>) {
  const input = reviewInput.parse(raw);
  const o = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!o) throw new ReviewError("Sipariş bulunamadı.");
  if (o.status !== "DELIVERED") throw new ReviewError("Yorumu sipariş teslim edildikten sonra yazabilirsiniz.");
  if (!o.items.some((i) => i.productId === input.productId)) throw new ReviewError("Bu ürün bu siparişte yok.");
  const exists = await prisma.productReview.findUnique({ where: { orderId_productId: { orderId, productId: input.productId } } });
  if (exists) throw new ReviewError("Bu ürün için yorumunuz zaten var.");
  return prisma.productReview.create({
    data: { orderId, productId: input.productId, customerId: o.customerId, authorName: shortName(o.customerName), rating: input.rating, text: input.text },
  });
}

// ─── Admin ──────────────────────────────────────────────────────────

export async function listReviewsAdmin() {
  const rows = await prisma.productReview.findMany({ orderBy: { createdAt: "desc" }, take: 300, include: { product: { select: { name: true, slug: true } }, order: { select: { seq: true } } } });
  return rows.map((r) => ({
    id: r.id,
    product: r.product.name,
    slug: r.product.slug,
    orderSeq: r.order.seq,
    author: r.authorName,
    rating: r.rating,
    text: r.text,
    isPublished: r.isPublished,
    createdAt: r.createdAt.toISOString(),
  }));
}

export async function setReviewPublished(id: string, isPublished: boolean) {
  return prisma.productReview.update({ where: { id }, data: { isPublished } });
}

// ─── Stock alerts ───────────────────────────────────────────────────

export const stockAlertInput = z.object({
  slug: z.string().trim().min(1).max(120),
  variant: z.string().trim().max(40).optional(),
  contact: z
    .string()
    .trim()
    .max(160)
    .transform((v, ctx) => {
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return v.toLowerCase();
      const phone = normalizePhone(v);
      if (phone) return phone;
      ctx.addIssue({ code: "custom", message: "Geçerli bir e-posta veya cep telefonu yazın." });
      return v;
    }),
});

export async function createStockAlert(raw: z.input<typeof stockAlertInput>, ip: string) {
  const input = stockAlertInput.parse(raw);
  const product = await prisma.product.findFirst({ where: { slug: input.slug, published: true } });
  if (!product) throw new ReviewError("Ürün bulunamadı.");
  const hourAgo = new Date(Date.now() - 3600_000);
  if ((await prisma.loginAttempt.count({ where: { key: `alert:ip:${ip}`, createdAt: { gte: hourAgo } } })) >= 10) throw new ReviewError("Çok fazla istek. Lütfen daha sonra deneyin.");
  await prisma.loginAttempt.create({ data: { key: `alert:ip:${ip}`, success: true } });
  await prisma.stockAlert.upsert({
    where: { productId_contact: { productId: product.id, contact: input.contact } },
    create: { productId: product.id, contact: input.contact, variantLabel: input.variant || null },
    update: { notifiedAt: null, variantLabel: input.variant || null },
  });
}

export async function listStockAlerts() {
  const rows = await prisma.stockAlert.findMany({ where: { notifiedAt: null }, orderBy: { createdAt: "desc" }, take: 500, include: { product: { select: { name: true, slug: true, status: true } } } });
  return rows.map((r) => ({ id: r.id, product: r.product.name, slug: r.product.slug, productStatus: r.product.status, variant: r.variantLabel, contact: r.contact, createdAt: r.createdAt.toISOString() }));
}

export async function markStockAlertNotified(id: string) {
  return prisma.stockAlert.update({ where: { id }, data: { notifiedAt: new Date() } });
}
