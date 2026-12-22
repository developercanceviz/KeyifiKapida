/**
 * Business logic shared by the admin panel (server actions) and the MCP server.
 * Every mutation: validate (zod) → write → audit log → refresh public pages.
 */
import { createHash, randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { normalizeTr } from "@/lib/utils";
import { CATEGORY_ICONS } from "@/lib/catalog/types";
import { hashPassword } from "@/lib/auth/server";
import { isOwnVideoUrl, youtubeId, type MediaKind } from "@/lib/catalog/media";

export interface Actor {
  name: string;
  via: "admin" | "mcp";
}

// ─── helpers ────────────────────────────────────────────────────────

export function slugify(input: string): string {
  return normalizeTr(input).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
}

async function audit(actor: Actor, action: string, entity: string, entityId: string | null, summary: string) {
  await prisma.auditLog.create({ data: { actor: actor.name, via: actor.via, action, entity, entityId, summary: summary.slice(0, 500) } });
}

/** Refresh every public page after content changes. */
function refreshSite() {
  revalidatePath("/", "layout");
}

const optText = (max: number) =>
  z
    .string()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v && v.trim() ? v.trim() : null));
const imageRef = z.object({ src: z.string().min(1).max(500), alt: z.string().max(200).default("") });
/** Product gallery item: image, uploaded video or YouTube link. */
const mediaRef = imageRef
  .extend({ type: z.enum(["image", "video", "youtube"]).default("image"), poster: z.string().max(500).nullable().optional() })
  .superRefine((m, ctx) => {
    if (m.type === "youtube" && !youtubeId(m.src)) ctx.addIssue({ code: "custom", message: "Geçerli bir YouTube bağlantısı girin." });
    if (m.type === "video" && !isOwnVideoUrl(m.src)) ctx.addIssue({ code: "custom", message: "Video yönetim panelinden yüklenmelidir." });
  });

// ─── Products ───────────────────────────────────────────────────────

export const productInput = z.object({
  name: z.string().trim().min(2, "Ürün adı en az 2 karakter olmalı.").max(120),
  slug: z.string().trim().max(80).optional(),
  category: z.string().trim().min(1, "Kategori seçin."),
  summary: z.string().trim().max(600).default(""),
  kind: optText(60),
  ingredients: optText(2000),
  allergens: optText(1000),
  storage: optText(600),
  status: z.enum(["AVAILABLE", "ENQUIRY", "UNAVAILABLE"]).default("ENQUIRY"),
  featured: z.boolean().default(false),
  giftable: z.boolean().default(false),
  freshRoasted: z.boolean().default(false),
  published: z.boolean().default(true),
  isSample: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(100000).default(0),
  variants: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(40),
        available: z.boolean().default(true),
        priceTry: z.number().positive().max(1_000_000).nullable().optional(),
        /** Sale price while the sale runs; dates are optional ISO instants (end exclusive) */
        salePriceTry: z.number().positive().max(1_000_000).nullable().optional(),
        saleStartsAt: z.string().datetime({ offset: true }).nullable().optional(),
        saleEndsAt: z.string().datetime({ offset: true }).nullable().optional(),
      }).superRefine((v, ctx) => {
        if (v.salePriceTry == null) return;
        if (v.priceTry == null || v.salePriceTry >= v.priceTry)
          ctx.addIssue({ code: "custom", message: `“${v.label}” için indirimli fiyat normal fiyattan düşük olmalı.` });
        if (v.saleStartsAt && v.saleEndsAt && new Date(v.saleEndsAt) <= new Date(v.saleStartsAt))
          ctx.addIssue({ code: "custom", message: `“${v.label}” için indirim bitişi başlangıçtan sonra olmalı.` });
      }),
    )
    .max(20)
    .default([]),
  images: z.array(mediaRef).max(12).default([]),
});
export type ProductInput = z.input<typeof productInput>;

const productAdminInclude = {
  category: { select: { slug: true, name: true } },
  variants: { orderBy: { sortOrder: "asc" } },
  images: { orderBy: { sortOrder: "asc" } },
} satisfies Prisma.ProductInclude;

export type AdminProduct = Prisma.ProductGetPayload<{ include: typeof productAdminInclude }>;

export function serializeProduct(p: AdminProduct) {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    category: p.category.slug,
    categoryName: p.category.name,
    summary: p.summary,
    kind: p.kind,
    ingredients: p.ingredients,
    allergens: p.allergens,
    storage: p.storage,
    status: p.status,
    featured: p.featured,
    giftable: p.giftable,
    freshRoasted: p.freshRoasted,
    published: p.published,
    isSample: p.isSample,
    sortOrder: p.sortOrder,
    variants: p.variants.map((v) => ({
      label: v.label,
      available: v.available,
      priceTry: v.priceTry == null ? null : Number(v.priceTry),
      salePriceTry: v.salePriceTry == null ? null : Number(v.salePriceTry),
      saleStartsAt: v.saleStartsAt?.toISOString() ?? null,
      saleEndsAt: v.saleEndsAt?.toISOString() ?? null,
    })),
    images: p.images.map((i) => ({ src: i.url, alt: i.alt, type: (i.kind as MediaKind) ?? "image", poster: i.poster })),
    updatedAt: p.updatedAt.toISOString(),
  };
}
export type SerializedProduct = ReturnType<typeof serializeProduct>;

export async function listProducts(filter: { q?: string; category?: string; status?: string; published?: boolean } = {}) {
  const where: Prisma.ProductWhereInput = {};
  if (filter.category) where.category = { slug: filter.category };
  if (filter.status && ["AVAILABLE", "ENQUIRY", "UNAVAILABLE"].includes(filter.status)) where.status = filter.status as Prisma.ProductWhereInput["status"];
  if (typeof filter.published === "boolean") where.published = filter.published;
  const rows = await prisma.product.findMany({
    where,
    include: productAdminInclude,
    orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }, { name: "asc" }],
  });
  const q = filter.q ? normalizeTr(filter.q) : "";
  return rows.filter((p) => !q || normalizeTr(`${p.name} ${p.slug} ${p.kind ?? ""}`).includes(q)).map(serializeProduct);
}

export async function getProductAdmin(idOrSlug: string) {
  const p = await prisma.product.findFirst({ where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] }, include: productAdminInclude });
  return p ? serializeProduct(p) : null;
}

async function resolveCategoryId(ref: string): Promise<string> {
  const c = await prisma.category.findFirst({ where: { OR: [{ id: ref }, { slug: ref }] }, select: { id: true } });
  if (!c) throw new Error(`Kategori bulunamadı: ${ref}`);
  return c.id;
}

async function uniqueSlug(table: "product" | "category" | "campaign", base: string, exceptId?: string): Promise<string> {
  const root = slugify(base) || "kayit";
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? root : `${root}-${i + 1}`;
    const where = { slug: candidate, ...(exceptId ? { NOT: { id: exceptId } } : {}) };
    const exists =
      table === "product"
        ? await prisma.product.findFirst({ where, select: { id: true } })
        : table === "category"
          ? await prisma.category.findFirst({ where, select: { id: true } })
          : await prisma.campaign.findFirst({ where, select: { id: true } });
    if (!exists) return candidate;
  }
  throw new Error("Benzersiz bağlantı adı oluşturulamadı.");
}

/** Create (no id) or update (id or slug). Variants and images are replaced as a whole. */
export async function saveProduct(raw: ProductInput, actor: Actor, idOrSlug?: string) {
  const input = productInput.parse(raw);
  const existing = idOrSlug ? await prisma.product.findFirst({ where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] }, select: { id: true } }) : null;
  if (idOrSlug && !existing) throw new Error(`Ürün bulunamadı: ${idOrSlug}`);
  const categoryId = await resolveCategoryId(input.category);
  const slug = await uniqueSlug("product", input.slug || input.name, existing?.id);

  const data = {
    slug,
    name: input.name,
    categoryId,
    summary: input.summary,
    kind: input.kind,
    ingredients: input.ingredients,
    allergens: input.allergens,
    storage: input.storage,
    status: input.status,
    featured: input.featured,
    giftable: input.giftable,
    freshRoasted: input.freshRoasted,
    published: input.published,
    isSample: input.isSample,
    sortOrder: input.sortOrder,
  };
  const variants = input.variants.map((v, i) => {
    const sale = v.salePriceTry != null;
    return {
      label: v.label,
      available: v.available,
      priceTry: v.priceTry ?? null,
      salePriceTry: sale ? v.salePriceTry! : null,
      saleStartsAt: sale && v.saleStartsAt ? new Date(v.saleStartsAt) : null,
      saleEndsAt: sale && v.saleEndsAt ? new Date(v.saleEndsAt) : null,
      sortOrder: i,
    };
  });
  const images = input.images.map((img, i) => ({
    url: img.type === "youtube" ? `https://www.youtube.com/watch?v=${youtubeId(img.src)}` : img.src,
    alt: img.alt,
    kind: img.type,
    poster: img.type === "image" ? null : (img.poster ?? null),
    sortOrder: i,
  }));

  const saved = await prisma.$transaction(async (tx) => {
    if (existing) {
      await tx.productVariant.deleteMany({ where: { productId: existing.id } });
      await tx.productImage.deleteMany({ where: { productId: existing.id } });
      return tx.product.update({
        where: { id: existing.id },
        data: { ...data, variants: { create: variants }, images: { create: images } },
        include: productAdminInclude,
      });
    }
    return tx.product.create({ data: { ...data, variants: { create: variants }, images: { create: images } }, include: productAdminInclude });
  });

  await audit(actor, existing ? "update" : "create", "product", saved.id, saved.name);
  refreshSite();
  return serializeProduct(saved);
}

/** Quick availability change (product status and/or individual variants). */
export async function setProductAvailability(
  idOrSlug: string,
  change: { status?: "AVAILABLE" | "ENQUIRY" | "UNAVAILABLE"; variants?: { label: string; available: boolean }[] },
  actor: Actor,
) {
  const p = await prisma.product.findFirst({ where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] }, include: { variants: true } });
  if (!p) throw new Error(`Ürün bulunamadı: ${idOrSlug}`);
  await prisma.$transaction(async (tx) => {
    if (change.status) await tx.product.update({ where: { id: p.id }, data: { status: change.status } });
    for (const v of change.variants ?? []) {
      const match = p.variants.find((x) => x.label.toLowerCase() === v.label.toLowerCase());
      if (!match) throw new Error(`Gramaj bulunamadı: ${v.label}`);
      await tx.productVariant.update({ where: { id: match.id }, data: { available: v.available } });
    }
  });
  await audit(actor, "availability", "product", p.id, `${p.name}: ${JSON.stringify(change)}`);
  refreshSite();
  return getProductAdmin(p.id);
}

export async function deleteProduct(idOrSlug: string, actor: Actor) {
  const p = await prisma.product.findFirst({ where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] } });
  if (!p) throw new Error(`Ürün bulunamadı: ${idOrSlug}`);
  await prisma.product.delete({ where: { id: p.id } });
  await audit(actor, "delete", "product", p.id, p.name);
  refreshSite();
}

// ─── Categories ─────────────────────────────────────────────────────

export const categoryInput = z.object({
  name: z.string().trim().min(2).max(60),
  slug: z.string().trim().max(60).optional(),
  intro: z.string().trim().max(300).default(""),
  icon: z.enum(CATEGORY_ICONS as [string, ...string[]]).default("nut"),
  image: imageRef.nullable().optional(),
  sortOrder: z.number().int().min(0).max(1000).default(0),
  isActive: z.boolean().default(true),
  showOnHome: z.boolean().default(true),
});
export type CategoryInput = z.input<typeof categoryInput>;

export async function listCategoriesAdmin() {
  const rows = await prisma.category.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { products: true } } } });
  return rows.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    intro: c.intro,
    icon: c.icon,
    image: c.imageUrl ? { src: c.imageUrl, alt: c.imageAlt ?? "" } : null,
    sortOrder: c.sortOrder,
    isActive: c.isActive,
    showOnHome: c.showOnHome,
    productCount: c._count.products,
  }));
}

export async function saveCategory(raw: CategoryInput, actor: Actor, idOrSlug?: string) {
  const input = categoryInput.parse(raw);
  const existing = idOrSlug ? await prisma.category.findFirst({ where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] } }) : null;
  if (idOrSlug && !existing) throw new Error(`Kategori bulunamadı: ${idOrSlug}`);
  const slug = await uniqueSlug("category", input.slug || input.name, existing?.id);
  const data = {
    slug,
    name: input.name,
    intro: input.intro,
    icon: input.icon,
    imageUrl: input.image?.src ?? null,
    imageAlt: input.image?.alt ?? null,
    sortOrder: input.sortOrder,
    isActive: input.isActive,
    showOnHome: input.showOnHome,
  };
  const saved = existing ? await prisma.category.update({ where: { id: existing.id }, data }) : await prisma.category.create({ data });
  await audit(actor, existing ? "update" : "create", "category", saved.id, saved.name);
  refreshSite();
  return saved;
}

export async function deleteCategory(idOrSlug: string, actor: Actor) {
  const c = await prisma.category.findFirst({ where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] }, include: { _count: { select: { products: true } } } });
  if (!c) throw new Error(`Kategori bulunamadı: ${idOrSlug}`);
  if (c._count.products > 0) throw new Error("Bu kategoride ürün var. Önce ürünleri başka kategoriye taşıyın veya silin.");
  await prisma.category.delete({ where: { id: c.id } });
  await audit(actor, "delete", "category", c.id, c.name);
  refreshSite();
}

// ─── Campaigns ──────────────────────────────────────────────────────

export const campaignInput = z
  .object({
    title: z.string().trim().min(3).max(120),
    slug: z.string().trim().max(80).optional(),
    description: z.string().trim().min(3).max(1000),
    terms: z.string().trim().min(3, "Kampanya koşullarını yazın.").max(1500),
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
    published: z.boolean().default(true),
  })
  .refine((v) => v.endsAt > v.startsAt, { message: "Bitiş tarihi başlangıçtan sonra olmalı.", path: ["endsAt"] });
/** Dates may be ISO strings (MCP / forms) or Date objects. */
export type CampaignInput = Omit<z.input<typeof campaignInput>, "startsAt" | "endsAt"> & { startsAt: string | Date; endsAt: string | Date };

export async function listCampaigns() {
  return prisma.campaign.findMany({ orderBy: { startsAt: "desc" } });
}

export async function saveCampaign(raw: CampaignInput, actor: Actor, idOrSlug?: string) {
  const input = campaignInput.parse(raw);
  const existing = idOrSlug ? await prisma.campaign.findFirst({ where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] } }) : null;
  if (idOrSlug && !existing) throw new Error(`Kampanya bulunamadı: ${idOrSlug}`);
  const slug = await uniqueSlug("campaign", input.slug || input.title, existing?.id);
  const data = { ...input, slug };
  const saved = existing ? await prisma.campaign.update({ where: { id: existing.id }, data }) : await prisma.campaign.create({ data });
  await audit(actor, existing ? "update" : "create", "campaign", saved.id, saved.title);
  refreshSite();
  return saved;
}

export async function deleteCampaign(idOrSlug: string, actor: Actor) {
  const c = await prisma.campaign.findFirst({ where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] } });
  if (!c) throw new Error(`Kampanya bulunamadı: ${idOrSlug}`);
  await prisma.campaign.delete({ where: { id: c.id } });
  await audit(actor, "delete", "campaign", c.id, c.title);
  refreshSite();
}

// ─── FAQ ────────────────────────────────────────────────────────────

export const faqInput = z.object({
  groupKey: z.enum(["siparis", "urunler", "teslimat", "magaza"]),
  question: z.string().trim().min(5).max(300),
  answer: z.string().trim().min(2).max(2000),
  approved: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(10000).default(0),
});
export type FaqInput = z.input<typeof faqInput>;

export async function listFaq() {
  return prisma.faqItem.findMany({ orderBy: [{ groupKey: "asc" }, { sortOrder: "asc" }] });
}

export async function saveFaq(raw: FaqInput, actor: Actor, id?: string) {
  const input = faqInput.parse(raw);
  const saved = id ? await prisma.faqItem.update({ where: { id }, data: input }) : await prisma.faqItem.create({ data: input });
  await audit(actor, id ? "update" : "create", "faq", saved.id, saved.question);
  refreshSite();
  return saved;
}

export async function deleteFaq(id: string, actor: Actor) {
  const f = await prisma.faqItem.delete({ where: { id } });
  await audit(actor, "delete", "faq", id, f.question);
  refreshSite();
}

// ─── Store settings ─────────────────────────────────────────────────

const urlOrNull = z
  .string()
  .trim()
  .max(1000)
  .optional()
  .nullable()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || /^https:\/\//.test(v), "Bağlantı https:// ile başlamalı.");

/** TRY amount or null (empty = not set). */
const money = z.number().min(0).max(1_000_000).nullable().optional();

export const settingsInput = z
  .object({
    whatsappNumber: z.string().trim().regex(/^\d{10,15}$/, "WhatsApp numarası ülke koduyla yalnızca rakam olmalı (ör. 905xxxxxxxxx)."),
    whatsappDisplay: z.string().trim().min(5).max(30),
    phoneTel: optText(20),
    phoneDisplay: optText(30),
    instagramHandle: z.string().trim().max(60),
    instagramUrl: z.string().trim().url().max(200),
    addressNeighbourhood: z.string().trim().max(80),
    addressDistrict: z.string().trim().max(60),
    addressCity: z.string().trim().max(60),
    addressStreet: optText(160),
    mapUrl: urlOrNull,
    mapEmbedUrl: urlOrNull.refine((v) => v === null || /^https:\/\/(www\.)?google\.[a-z.]+\/maps\/embed/.test(v), "Harita gömme bağlantısı Google Maps 'embed' bağlantısı olmalı."),
    openingHours: z.array(z.object({ days: z.string().trim().min(1).max(60), hours: z.string().trim().min(1).max(60) })).max(10),
    heroHeadline: z.string().trim().min(3).max(80),
    heroSubtitle: z.string().trim().max(300),
    heroImageUrl: optText(500),
    heroImageAlt: optText(200),
    heroImageMobileUrl: optText(500),
    dealCards: z
      .array(z.object({ product: z.string().trim().min(1).max(120), variant: z.string().trim().max(40).default(""), image: imageRef.nullable().default(null) }))
      .max(8, "En fazla 8 fırsat kartı eklenebilir."),
    heroSlides: z
      .array(
        z.object({
          image: imageRef.nullable(),
          mobileImage: imageRef.nullable().default(null),
          title: z.string().trim().min(3, "Her slaytın bir başlığı olmalı (en az 3 karakter).").max(80),
          text: z.string().trim().max(300).default(""),
          ctaLabel: z.string().trim().max(30).default(""),
          ctaHref: z
            .string()
            .trim()
            .max(300)
            .default("")
            .refine((v) => v === "" || /^\/(?!\/)/.test(v) || /^https:\/\//.test(v), "Düğme bağlantısı / ile başlamalı (örn. /hediye) veya https:// olmalı."),
        }),
      )
      .max(5, "En fazla 5 ek slayt eklenebilir."),
    aboutStory: z.array(z.string().trim().min(1).max(1500)).max(10),
    shopPhotos: z.array(imageRef).max(12),
    announcementText: optText(160),
    announcementActive: z.boolean(),
    logoUrl: optText(500),
    brandTagline: optText(60),
    logoWidth: z.number().int().positive().max(4000).nullable().optional(),
    logoHeight: z.number().int().positive().max(4000).nullable().optional(),
    ordersEnabled: z.boolean(),
    cashOnDelivery: z.boolean(),
    cardOnDelivery: z.boolean(),
    minOrderAmount: money,
    deliveryAreaNote: optText(300),
    pickupEnabled: z.boolean(),
    pickupNote: optText(200),
    giftWrapEnabled: z.boolean(),
    giftWrapFee: money,
    giftBannerEnabled: z.boolean(),
    giftBannerTitle: optText(80),
    giftBannerText: optText(300),
    roastedTitle: optText(80),
    roastedText: optText(300),
    orderNotifyEmail: z
      .string()
      .trim()
      .max(160)
      .optional()
      .nullable()
      .transform((v) => (v ? v.toLowerCase() : null))
      .refine((v) => v === null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Bildirim e-postası geçerli olmalı."),
    sellerName: optText(160),
    taxOffice: optText(80),
    taxNumber: optText(20),
    sellerAddress: optText(300),
    contactEmail: z
      .string()
      .trim()
      .max(160)
      .optional()
      .nullable()
      .transform((v) => (v ? v.toLowerCase() : null))
      .refine((v) => v === null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "İletişim e-postası geçerli olmalı."),
    chamberRegistryNo: optText(60),
    foodRegistrationNo: optText(60),
    etbisNo: optText(60),
    etbisUrl: urlOrNull,
    googleRating: z.number().min(1).max(5).nullable().optional(),
    googleReviewCount: z.number().int().min(0).max(100000).nullable().optional(),
    googleMapsUrl: urlOrNull,
    moods: z
      .array(
        z.object({
          title: z.string().trim().min(2, "Başlık girin.").max(40),
          image: z.string().trim().min(1, "Görsel seçin.").max(500),
          products: z.array(z.string().trim().min(1).max(120)).min(1, "En az bir ürün seçin.").max(20),
        }),
      )
      .max(12),
    gaMeasurementId: optText(30).refine((v) => v == null || /^G-[A-Z0-9]{4,20}$/.test(v), "Google Analytics kimliği G-XXXXXXX biçiminde olmalı."),
  })
  .partial();
export type SettingsInput = z.input<typeof settingsInput>;

export async function getRawSettings() {
  return (await prisma.storeSettings.findUnique({ where: { id: 1 } })) ?? prisma.storeSettings.create({ data: { id: 1 } });
}

export async function updateSettings(raw: SettingsInput, actor: Actor) {
  const input = settingsInput.parse(raw);
  // Logo dimensions are read from the media library when a logo is chosen.
  if (input.logoUrl) {
    const m = await prisma.media.findUnique({ where: { url: input.logoUrl } });
    if (m?.width && m?.height) {
      input.logoWidth = m.width;
      input.logoHeight = m.height;
    }
  }
  await getRawSettings();
  const saved = await prisma.storeSettings.update({ where: { id: 1 }, data: input as Prisma.StoreSettingsUpdateInput });
  await audit(actor, "update", "settings", "1", Object.keys(input).join(", "));
  refreshSite();
  return saved;
}

// ─── Dashboard ──────────────────────────────────────────────────────

export async function dashboardStats(days = 30) {
  const since = new Date(Date.now() - days * 86400000);
  const since7 = new Date(Date.now() - 7 * 86400000);
  const now = new Date();
  const [products, unavailable, sample, unpublished, missingAllergen, activeCampaigns, draftFaq, enquiries, enquiries7, top, recent] = await Promise.all([
    prisma.product.count(),
    prisma.product.count({ where: { status: "UNAVAILABLE" } }),
    prisma.product.count({ where: { isSample: true } }),
    prisma.product.count({ where: { published: false } }),
    prisma.product.count({ where: { published: true, allergens: null } }),
    prisma.campaign.count({ where: { published: true, startsAt: { lte: now }, endsAt: { gte: now } } }),
    prisma.faqItem.count({ where: { approved: false } }),
    prisma.enquiryEvent.count({ where: { createdAt: { gte: since } } }),
    prisma.enquiryEvent.count({ where: { createdAt: { gte: since7 } } }),
    prisma.enquiryEvent.groupBy({
      by: ["productSlug"],
      where: { createdAt: { gte: since }, productSlug: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { productSlug: "desc" } },
      take: 8,
    }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
  ]);
  const names = await prisma.product.findMany({ where: { slug: { in: top.map((t) => t.productSlug!) } }, select: { slug: true, name: true } });
  return {
    days,
    products,
    unavailable,
    sample,
    unpublished,
    missingAllergen,
    activeCampaigns,
    draftFaq,
    enquiries,
    enquiries7,
    topProducts: top.map((t) => ({ slug: t.productSlug!, name: names.find((n) => n.slug === t.productSlug)?.name ?? t.productSlug!, count: t._count._all })),
    recent: recent.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
  };
}

export async function enquiryDaily(days = 30) {
  const since = new Date(Date.now() - days * 86400000);
  const rows = await prisma.enquiryEvent.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } });
  const map = new Map<string, number>();
  for (let i = days - 1; i >= 0; i--) map.set(new Date(Date.now() - i * 86400000).toISOString().slice(0, 10), 0);
  rows.forEach((r) => {
    const k = r.createdAt.toISOString().slice(0, 10);
    if (map.has(k)) map.set(k, (map.get(k) ?? 0) + 1);
  });
  return Array.from(map, ([date, count]) => ({ date, count }));
}

// ─── Admin users (OWNER only — enforced by callers) ─────────────────

export const userInput = z.object({
  email: z.string().trim().toLowerCase().email(),
  name: z.string().trim().max(80).default(""),
  role: z.enum(["OWNER", "STAFF"]),
  password: z.string().min(10, "Şifre en az 10 karakter olmalı.").max(200).optional(),
  isActive: z.boolean().default(true),
});

export async function listUsers() {
  return prisma.adminUser.findMany({
    orderBy: { createdAt: "asc" },
    select: { id: true, email: true, name: true, role: true, isActive: true, lastLoginAt: true, createdAt: true },
  });
}

export async function saveUser(raw: z.input<typeof userInput>, actor: Actor, id?: string) {
  const input = userInput.parse(raw);
  if (!id && !input.password) throw new Error("Yeni kullanıcı için şifre gerekli.");
  if (id) {
    const current = await prisma.adminUser.findUniqueOrThrow({ where: { id } });
    const demoting = current.role === "OWNER" && (input.role !== "OWNER" || !input.isActive);
    if (demoting && (await prisma.adminUser.count({ where: { role: "OWNER", isActive: true } })) <= 1) {
      throw new Error("En az bir aktif mağaza sahibi hesabı kalmalı.");
    }
  }
  const data = {
    email: input.email,
    name: input.name,
    role: input.role,
    isActive: input.isActive,
    ...(input.password ? { passwordHash: await hashPassword(input.password), sessionVersion: { increment: 1 } } : {}),
  };
  const saved = id
    ? await prisma.adminUser.update({ where: { id }, data: { ...data, ...(input.isActive ? {} : { sessionVersion: { increment: 1 } }) } })
    : await prisma.adminUser.create({ data: { ...data, passwordHash: await hashPassword(input.password!), sessionVersion: 0 } });
  await audit(actor, id ? "update" : "create", "user", saved.id, `${saved.email} (${saved.role}${saved.isActive ? "" : ", pasif"})`);
  return saved;
}

// ─── API keys (MCP) ─────────────────────────────────────────────────

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export async function listApiKeys() {
  return prisma.apiKey.findMany({ orderBy: { createdAt: "desc" }, include: { createdBy: { select: { email: true } } } });
}

/** Returns the plain token ONCE; only its hash is stored. */
export async function createApiKey(name: string, scope: "READ" | "WRITE", createdById: string, actor: Actor) {
  const clean = z.string().trim().min(2).max(60).parse(name);
  const token = `kk_${randomBytes(24).toString("base64url")}`;
  const key = await prisma.apiKey.create({ data: { name: clean, scope, prefix: token.slice(0, 7), hash: sha256(token), createdById } });
  await audit(actor, "create", "api_key", key.id, `${clean} (${scope})`);
  return { key, token };
}

export async function revokeApiKey(id: string, actor: Actor) {
  const key = await prisma.apiKey.update({ where: { id }, data: { revokedAt: new Date() } });
  await audit(actor, "revoke", "api_key", id, key.name);
}

export async function authenticateApiKey(token: string | null | undefined) {
  if (!token || !token.startsWith("kk_")) return null;
  const key = await prisma.apiKey.findUnique({ where: { hash: sha256(token) } });
  if (!key || key.revokedAt) return null;
  // Throttle lastUsedAt writes to once a minute.
  if (!key.lastUsedAt || Date.now() - key.lastUsedAt.getTime() > 60000) {
    await prisma.apiKey.update({ where: { id: key.id }, data: { lastUsedAt: new Date() } });
  }
  return key;
}

export async function listAudit(limit = 100) {
  return prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: Math.min(limit, 500) });
}
