/**
 * MCP server for Keyfi Kapıda. Exposes the catalog and store settings to
 * MCP clients (Claude Code, Claude Desktop, …). Read tools need a READ key;
 * write tools are only registered for WRITE keys. All writes go through the
 * same validated services as the admin panel and appear in the audit log.
 */
import { lookup } from "dns/promises";
import { isIP } from "net";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { prisma } from "@/lib/db";
import * as svc from "@/lib/admin/services";
import * as coupons from "@/lib/orders/coupons";
import { saveImage, slugifyFile } from "@/lib/admin/storage";
import { getProducts, matchesQuery } from "@/lib/catalog";
import { getSiteUrl } from "@/lib/site";
import * as orderSvc from "@/lib/orders/service";
import { ORDER_STATUSES } from "@/lib/orders/labels";

type Json = Record<string, unknown> | unknown[];
const ok = (data: Json | string) => ({
  content: [{ type: "text" as const, text: typeof data === "string" ? data : JSON.stringify(data, null, 2) }],
});
const err = (e: unknown) => ({
  isError: true,
  content: [{ type: "text" as const, text: e instanceof z.ZodError ? e.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("\n") : e instanceof Error ? e.message : String(e) }],
});

async function safe<T>(fn: () => Promise<T>) {
  try {
    const r = await fn();
    return ok((r ?? { ok: true }) as Json);
  } catch (e) {
    return err(e);
  }
}

const statusEnum = z.enum(["AVAILABLE", "ENQUIRY", "UNAVAILABLE"]);
const variantShape = z.object({
  label: z.string().describe("Gramaj etiketi, örn. '250 g' veya '1 kg'"),
  available: z.boolean().default(true),
  priceTry: z.number().positive().nullable().optional().describe("TL, KDV dahil. Boş/null → 'Fiyat için iletişime geçin'"),
  salePriceTry: z.number().positive().nullable().optional().describe("İndirimli fiyat (priceTry'dan düşük). Yalnızca mağaza sahibi bir indirim belirlediyse girin; null → indirim yok"),
  saleStartsAt: z.string().nullable().optional().describe("İndirim başlangıcı, ISO tarih-saat (örn. 2026-12-29T00:00:00+03:00); null → hemen"),
  saleEndsAt: z.string().nullable().optional().describe("İndirimin bittiği an (son günün ertesi 00:00, örn. 2027-01-01T00:00:00+03:00); null → süresiz"),
});
const imageShape = z.object({ src: z.string().describe("Görsel URL'i (medya kütüphanesinden)"), alt: z.string().default("") });

function isPrivateAddress(ip: string): boolean {
  if (ip.includes(":")) {
    const v = ip.toLowerCase();
    return v === "::1" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80") || v.startsWith("::ffff:127.") || v === "::";
  }
  const [a, b] = ip.split(".").map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
}

/** Download a public https image safely (no internal network access, size/time limits). */
async function fetchPublicImage(url: string): Promise<{ data: Buffer; type: string; name: string }> {
  const u = new URL(url);
  if (u.protocol !== "https:") throw new Error("Yalnızca https:// görsel adresleri kabul edilir.");
  const addrs = isIP(u.hostname) ? [{ address: u.hostname }] : await lookup(u.hostname, { all: true });
  if (addrs.some((a) => isPrivateAddress(a.address))) throw new Error("Bu adrese erişim izni yok.");
  const res = await fetch(u, { redirect: "error", signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`Görsel indirilemedi (HTTP ${res.status}).`);
  const type = res.headers.get("content-type")?.split(";")[0] ?? "";
  if (!type.startsWith("image/")) throw new Error("Adres bir görsel döndürmedi.");
  const buf = Buffer.from(await res.arrayBuffer());
  return { data: buf, type, name: slugifyFile(u.pathname.split("/").pop() || "gorsel") };
}

export function createMcpServer(key: { id: string; name: string; scope: "READ" | "WRITE" }) {
  const server = new McpServer(
    { name: "keyfi-kuruyemis", version: "1.0.0" },
    {
      instructions:
        "Keyfi Kapıda (keyfikapida.com; mağaza Akabe Mah., Karatay / Konya) ürün kataloğu ve mağaza bilgileri. Site Türkçedir; ürün adları, açıklamalar ve SSS Türkçe yazılmalıdır. " +
        "Sipariş web sitesindeki sepetten (kapıda nakit/kart ödeme, online ödeme yok) veya WhatsApp üzerinden alınır. Sipariş araçları müşteri kişisel verisi içerir; yalnızca sipariş işlemleri için kullan. Fiyat, içerik, alerjen, çalışma saati, adres gibi bilgileri ASLA uydurma — yalnızca kullanıcının verdiği doğrulanmış bilgileri gir. " +
        "Ürün durumları: AVAILABLE (mevcut), ENQUIRY (fiyat/stok sorulur), UNAVAILABLE (tükendi). Değişiklikler sitede hemen yayınlanır ve işlem kaydına yazılır.",
    },
  );
  const actor: svc.Actor = { name: `MCP: ${key.name}`, via: "mcp" };
  const site = getSiteUrl();
  const withUrl = <T extends { slug: string; published?: boolean }>(p: T) => ({ ...p, url: site && p.published !== false ? `${site}/urun/${p.slug}` : `/urun/${p.slug}` });

  // ─── Read tools ───────────────────────────────────────────────────

  server.registerTool(
    "list_categories",
    { title: "Kategorileri listele", description: "Tüm kategoriler (gizli olanlar dahil) ve ürün sayıları.", annotations: { readOnlyHint: true } },
    async () => safe(() => svc.listCategoriesAdmin()),
  );

  server.registerTool(
    "list_products",
    {
      title: "Ürünleri listele",
      description: "Ürünleri listeler (yayında olmayanlar dahil). Kategori, durum veya metinle filtrelenebilir.",
      inputSchema: {
        category: z.string().optional().describe("Kategori slug'ı, örn. 'kuruyemis'"),
        status: statusEnum.optional(),
        query: z.string().optional().describe("Ad / slug içinde arama"),
        published: z.boolean().optional(),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ category, status, query, published }) => safe(async () => (await svc.listProducts({ category, status, q: query, published })).map(withUrl)),
  );

  server.registerTool(
    "get_product",
    { title: "Ürün ayrıntısı", description: "Tek bir ürünün tüm bilgileri (id veya slug ile).", inputSchema: { product: z.string().describe("Ürün id'si veya slug'ı") }, annotations: { readOnlyHint: true } },
    async ({ product }) =>
      safe(async () => {
        const p = await svc.getProductAdmin(product);
        if (!p) throw new Error(`Ürün bulunamadı: ${product}`);
        return withUrl(p);
      }),
  );

  server.registerTool(
    "search_site",
    {
      title: "Sitede ara",
      description: "Ziyaretçinin sitede göreceği şekilde arama yapar (yalnızca yayındaki ürünler, Türkçe karakter ve ek toleranslı).",
      inputSchema: { query: z.string().min(1) },
      annotations: { readOnlyHint: true },
    },
    async ({ query }) => safe(async () => (await getProducts()).filter((p) => matchesQuery(p, query)).map((p) => ({ slug: p.slug, name: p.name, category: p.categoryName, status: p.status }))),
  );

  server.registerTool(
    "list_campaigns",
    { title: "Kampanyaları listele", description: "Tüm kampanyalar (geçmiş, aktif, planlanmış).", annotations: { readOnlyHint: true } },
    async () => safe(() => svc.listCampaigns()),
  );

  server.registerTool(
    "list_faq",
    { title: "SSS listele", description: "Sıkça sorulan sorular; approved=false olanlar sitede görünmez.", annotations: { readOnlyHint: true } },
    async () => safe(() => svc.listFaq()),
  );

  server.registerTool(
    "get_store_settings",
    { title: "Mağaza bilgileri", description: "İletişim, adres, çalışma saatleri, ana sayfa metinleri, duyuru ve gizlilik metni.", annotations: { readOnlyHint: true } },
    async () =>
      safe(async () => {
        const s = await svc.getRawSettings();
        return { ...s, updatedAt: s.updatedAt.toISOString() };
      }),
  );

  server.registerTool(
    "get_enquiry_stats",
    {
      title: "WhatsApp tıklama istatistikleri",
      description: "Son N günde 'WhatsApp'tan sor' tıklamaları ve en çok sorulan ürünler. Anonimdir; gerçek sipariş sayısı değildir.",
      inputSchema: { days: z.number().int().min(1).max(365).default(30) },
      annotations: { readOnlyHint: true },
    },
    async ({ days }) =>
      safe(async () => {
        const s = await svc.dashboardStats(days);
        return { days, totalClicks: s.enquiries, last7Days: s.enquiries7, topProducts: s.topProducts, daily: await svc.enquiryDaily(Math.min(days, 90)) };
      }),
  );

  server.registerTool(
    "list_media",
    { title: "Medya kütüphanesi", description: "Yüklenmiş görseller (ürün/kategori görseli olarak kullanılabilir).", annotations: { readOnlyHint: true } },
    async () => safe(() => prisma.media.findMany({ orderBy: { createdAt: "desc" }, take: 200, select: { id: true, url: true, alt: true, width: true, height: true } })),
  );

  if (key.scope !== "WRITE") return server;

  // ─── Write tools ──────────────────────────────────────────────────

  const productFields = {
    name: z.string().describe("Ürün adı (Türkçe)"),
    category: z.string().describe("Kategori slug'ı"),
    summary: z.string().default("").describe("Kısa açıklama. Doğrulanmamış sağlık/menşe iddiası yazma."),
    slug: z.string().optional().describe("Boşsa addan üretilir"),
    kind: z.string().nullable().optional().describe("Filtre için çeşit, örn. 'Antep fıstığı'"),
    ingredients: z.string().nullable().optional(),
    allergens: z.string().nullable().optional(),
    storage: z.string().nullable().optional(),
    status: statusEnum.default("ENQUIRY"),
    featured: z.boolean().default(false),
    giftable: z.boolean().default(false).describe("Hediye sayfasında (/hediye) gösterilsin"),
    freshRoasted: z.boolean().default(false).describe("Dükkânda taze kavruluyor; ana sayfadaki “Taze kavrulmuş” bölümünde gösterilsin"),
    published: z.boolean().default(true),
    isSample: z.boolean().default(false),
    sortOrder: z.number().int().min(0).default(0),
    variants: z.array(variantShape).default([]),
    images: z.array(imageShape).default([]),
  };

  server.registerTool(
    "create_product",
    { title: "Ürün oluştur", description: "Yeni ürün ekler. Fiyat bilinmiyorsa priceTry boş bırakılmalı.", inputSchema: productFields, annotations: { destructiveHint: false } },
    async (input) => safe(async () => withUrl(await svc.saveProduct(input, actor))),
  );

  server.registerTool(
    "update_product",
    {
      title: "Ürün güncelle",
      description: "Mevcut ürünü günceller. Yalnızca verilen alanlar değişir. 'variants' veya 'images' verilirse listenin TAMAMI değiştirilir. images öğeleri {src, alt, type: image|video|youtube, poster?}; YouTube için type 'youtube' ve src olarak video bağlantısı verilebilir, video dosyaları yalnızca panelden yüklenir.",
      inputSchema: {
        product: z.string().describe("Ürün id'si veya slug'ı"),
        ...Object.fromEntries(Object.entries(productFields).map(([k, v]) => [k, (v as z.ZodTypeAny).optional()])),
      } as { product: z.ZodString } & { [K in keyof typeof productFields]: z.ZodOptional<(typeof productFields)[K]> },
      annotations: { destructiveHint: false, idempotentHint: true },
    },
    async ({ product, ...patch }) =>
      safe(async () => {
        const current = await svc.getProductAdmin(product);
        if (!current) throw new Error(`Ürün bulunamadı: ${product}`);
        const defined = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined));
        return withUrl(await svc.saveProduct({ ...current, ...defined }, actor, current.id));
      }),
  );

  server.registerTool(
    "set_product_availability",
    {
      title: "Stok durumu değiştir",
      description: "Ürünün genel durumunu ve/veya belirli gramajların mevcut olup olmadığını değiştirir.",
      inputSchema: {
        product: z.string().describe("Ürün id'si veya slug'ı"),
        status: statusEnum.optional(),
        variants: z.array(z.object({ label: z.string(), available: z.boolean() })).optional(),
      },
      annotations: { idempotentHint: true },
    },
    async ({ product, status, variants }) => safe(() => svc.setProductAvailability(product, { status, variants }, actor)),
  );

  server.registerTool(
    "set_product_prices",
    {
      title: "Fiyatları güncelle",
      description: "Gramaj etiketine göre fiyat günceller (TL, KDV dahil). null → fiyat gizlenir ('iletişime geçin').",
      inputSchema: { product: z.string(), prices: z.array(z.object({ label: z.string(), priceTry: z.number().positive().nullable() })).min(1) },
      annotations: { idempotentHint: true },
    },
    async ({ product, prices }) =>
      safe(async () => {
        const current = await svc.getProductAdmin(product);
        if (!current) throw new Error(`Ürün bulunamadı: ${product}`);
        for (const p of prices) {
          if (!current.variants.some((v) => v.label.toLowerCase() === p.label.toLowerCase())) throw new Error(`Gramaj bulunamadı: ${p.label}. Mevcut: ${current.variants.map((v) => v.label).join(", ")}`);
        }
        const variants = current.variants.map((v) => {
          const m = prices.find((p) => p.label.toLowerCase() === v.label.toLowerCase());
          return m ? { ...v, priceTry: m.priceTry } : v;
        });
        return withUrl(await svc.saveProduct({ ...current, variants }, actor, current.id));
      }),
  );

  server.registerTool(
    "delete_product",
    { title: "Ürün sil", description: "Ürünü kalıcı olarak siler. Geçici gizlemek için update_product ile published=false tercih edin.", inputSchema: { product: z.string() }, annotations: { destructiveHint: true } },
    async ({ product }) => safe(async () => (await svc.deleteProduct(product, actor), { deleted: product })),
  );

  server.registerTool(
    "add_image_from_url",
    {
      title: "URL'den görsel ekle",
      description: "Herkese açık bir https görselini indirir, WebP'ye çevirir, medya kütüphanesine ekler. 'product' verilirse ürünün görsellerinin sonuna eklenir.",
      inputSchema: { url: z.string().url(), alt: z.string().describe("Görselde ne olduğunu anlatan Türkçe açıklama"), product: z.string().optional() },
    },
    async ({ url, alt, product }) =>
      safe(async () => {
        const img = await fetchPublicImage(url);
        const media = await saveImage({ data: img.data, filename: img.name, contentType: img.type, alt });
        if (product) {
          const current = await svc.getProductAdmin(product);
          if (!current) throw new Error(`Ürün bulunamadı: ${product}`);
          await svc.saveProduct({ ...current, images: [...current.images, { src: media.url, alt }] }, actor, current.id);
        }
        return { media: { id: media.id, url: media.url, width: media.width, height: media.height }, attachedTo: product ?? null };
      }),
  );

  server.registerTool(
    "upsert_category",
    {
      title: "Kategori oluştur/güncelle",
      description: "'category' verilirse günceller (verilmeyen alanlar korunur), verilmezse yeni kategori oluşturur.",
      inputSchema: {
        category: z.string().optional().describe("Güncellenecek kategori id/slug"),
        name: z.string().optional(),
        slug: z.string().optional(),
        intro: z.string().optional(),
        icon: z.enum(["nut", "coffee", "dessert", "leaf", "cookie", "candy"]).optional(),
        image: imageShape.nullable().optional(),
        sortOrder: z.number().int().min(0).optional(),
        isActive: z.boolean().optional(),
        showOnHome: z.boolean().optional().describe("Ana sayfada bu kategori için ürün bölümü gösterilsin mi"),
      },
    },
    async ({ category, ...patch }) =>
      safe(async () => {
        const defined = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined));
        if (!category) return svc.saveCategory(defined as svc.CategoryInput, actor);
        const cur = (await svc.listCategoriesAdmin()).find((c) => c.id === category || c.slug === category);
        if (!cur) throw new Error(`Kategori bulunamadı: ${category}`);
        return svc.saveCategory({ ...cur, ...defined } as svc.CategoryInput, actor, cur.id);
      }),
  );

  server.registerTool(
    "upsert_campaign",
    {
      title: "Kampanya oluştur/güncelle",
      description: "Kampanya ekler veya günceller. Tarihler ISO 8601 (örn. 2026-12-20T00:00:00+03:00). Koşullar açıkça yazılmalı.",
      inputSchema: {
        campaign: z.string().optional().describe("Güncellenecek kampanya id/slug"),
        title: z.string(),
        description: z.string(),
        terms: z.string(),
        startsAt: z.string(),
        endsAt: z.string(),
        published: z.boolean().default(true),
      },
    },
    async ({ campaign, ...input }) => safe(() => svc.saveCampaign(input, actor, campaign)),
  );

  server.registerTool(
    "list_coupons",
    { title: "Kuponları listele", description: "İndirim kuponları, kullanım sayıları ve toplam indirim tutarı.", annotations: { readOnlyHint: true } },
    async () => safe(() => coupons.listCoupons()),
  );

  server.registerTool(
    "upsert_coupon",
    {
      title: "Kupon oluştur/güncelle",
      description: "Siparişte yazılan indirim kodu. type PERCENT (value 1–90) veya FIXED (₺). Tarihler ISO 8601. perCustomerLimit boş = sınırsız.",
      inputSchema: {
        coupon: z.string().optional().describe("Güncellenecek kupon id/kodu"),
        code: z.string(),
        description: z.string().default(""),
        type: z.enum(["PERCENT", "FIXED"]),
        value: z.number().positive(),
        minSubtotal: z.number().min(0).nullable().optional(),
        maxDiscount: z.number().min(0).nullable().optional(),
        startsAt: z.string().nullable().optional(),
        endsAt: z.string().nullable().optional(),
        usageLimit: z.number().int().min(1).nullable().optional(),
        perCustomerLimit: z.number().int().min(1).nullable().optional(),
        firstOrderOnly: z.boolean().default(false),
        isActive: z.boolean().default(true),
      },
    },
    async ({ coupon, ...input }) => safe(() => coupons.saveCoupon(input, actor, coupon)),
  );

  server.registerTool(
    "delete_coupon",
    { title: "Kupon sil", inputSchema: { coupon: z.string() }, annotations: { destructiveHint: true } },
    async ({ coupon }) => safe(async () => (await coupons.deleteCoupon(coupon, actor), { deleted: coupon })),
  );

  server.registerTool(
    "delete_campaign",
    { title: "Kampanya sil", inputSchema: { campaign: z.string() }, annotations: { destructiveHint: true } },
    async ({ campaign }) => safe(async () => (await svc.deleteCampaign(campaign, actor), { deleted: campaign })),
  );

  server.registerTool(
    "upsert_faq",
    {
      title: "SSS ekle/güncelle",
      description: "Soru-cevap ekler veya günceller. approved=true olmadıkça sitede görünmez; mağaza onaylamadıysa approved=false bırak.",
      inputSchema: {
        id: z.string().optional(),
        groupKey: z.enum(["siparis", "urunler", "teslimat", "magaza"]),
        question: z.string(),
        answer: z.string(),
        approved: z.boolean().default(false),
        sortOrder: z.number().int().min(0).default(0),
      },
    },
    async ({ id, ...input }) => safe(() => svc.saveFaq(input, actor, id)),
  );

  server.registerTool(
    "delete_faq",
    { title: "SSS sil", inputSchema: { id: z.string() }, annotations: { destructiveHint: true } },
    async ({ id }) => safe(async () => (await svc.deleteFaq(id, actor), { deleted: id })),
  );

  server.registerTool(
    "update_store_settings",
    {
      title: "Mağaza bilgilerini güncelle",
      description:
        "Yalnızca verilen alanları günceller. Alanlar: whatsappNumber (yalnız rakam, 90...), whatsappDisplay, phoneTel, phoneDisplay, instagramHandle, instagramUrl, addressNeighbourhood, addressDistrict, addressCity, addressStreet, mapUrl, mapEmbedUrl, openingHours [{days,hours}], heroHeadline, heroSubtitle, heroImageUrl, heroImageAlt (karşılama alanının 1. slaytı), heroSlides [{image:{src,alt}|null, title, text, ctaLabel, ctaHref}] (en fazla 5 ek slayt; liste tamamen değişir), roastedTitle, roastedText (ana sayfa taze kavrulmuş bölümü), heroImageMobileUrl (1. slaytın telefon görseli, kare/dikey), dealCards [{product: ürün slug, variant: gramaj etiketi, image: {src,alt}|null}] (fırsat kartları; fiyat ve indirim üründen okunur, en fazla 8), aboutStory [paragraf], shopPhotos [{src,alt}], announcementText, announcementActive, logoUrl (rozet görseli; boş → mağaza rozeti), brandTagline (marka adının altındaki satır; boş → 'Keyf-i Kuruyemiş · Konya'), ordersEnabled, cashOnDelivery, cardOnDelivery, minOrderAmount, deliveryAreaNote, sellerName, taxOffice, taxNumber, sellerAddress, contactEmail, chamberRegistryNo, foodRegistrationNo, etbisNo, etbisUrl. Yasal metinler ve teslimat bölgeleri/saatleri yalnızca yönetim panelinden düzenlenir. Doğrulanmamış adres/saat/telefon/vergi/sicil bilgisi girme.",
      inputSchema: { settings: z.record(z.unknown()).describe("Güncellenecek alanlar") },
    },
    async ({ settings }) =>
      safe(async () => {
        const s = await svc.updateSettings(settings as svc.SettingsInput, actor);
        return { ...s, updatedAt: s.updatedAt.toISOString() };
      }),
  );

  // ─── Orders (personal data → WRITE keys only) ─────────────────────

  server.registerTool(
    "list_orders",
    {
      title: "Siparişleri listele",
      description: "Web sitesinden gelen siparişler. status: open (açık olanlar) veya PENDING (yeni), PREPARING, OUT_FOR_DELIVERY, DELIVERED, CANCELLED, RETURNED (iade). q: sipariş no / ad / e-posta / telefon.",
      inputSchema: { status: z.string().optional(), q: z.string().optional(), limit: z.number().int().min(1).max(100).default(20) },
      annotations: { readOnlyHint: true },
    },
    async ({ status, q, limit }) => safe(async () => (await orderSvc.listOrders({ status, q, take: limit })).map(stripToken)),
  );

  server.registerTool(
    "courier_day",
    {
      title: "Kurye listesi ve gün sonu",
      description: "Bir teslimat gününün siparişleri (iptal/iade hariç) ve nakit/kart toplamları: beklenen, tahsil edilen (teslim edildi), kalan. date: YYYY-MM-DD.",
      inputSchema: { date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) },
      annotations: { readOnlyHint: true },
    },
    async ({ date }) =>
      safe(async () => {
        const d = await orderSvc.courierDay(date);
        return { ...d, run: d.run.map(stripToken), excluded: d.excluded.map((o) => ({ number: o.number, status: o.status })) };
      }),
  );

  server.registerTool(
    "get_order",
    { title: "Sipariş ayrıntısı", inputSchema: { order: z.string().describe("Sipariş no (KK-00001) veya id") }, annotations: { readOnlyHint: true } },
    async ({ order }) =>
      safe(async () => {
        const o = await orderSvc.getOrderAdmin(order);
        if (!o) throw new Error(`Sipariş bulunamadı: ${order}`);
        return stripToken(o);
      }),
  );

  server.registerTool(
    "update_order_status",
    {
      title: "Sipariş durumunu değiştir",
      description: "Durumu günceller; müşteri hesabında görünür (e-posta ayarlıysa müşteriye bildirilir). İptalde 'note' iptal nedenidir.",
      inputSchema: {
        order: z.string().describe("Sipariş no (KK-00001) veya id"),
        status: z.enum(ORDER_STATUSES as [string, ...string[]]),
        note: z.string().max(500).optional(),
      },
    },
    async ({ order, status, note }) =>
      safe(async () => {
        const o = await orderSvc.updateOrderStatus(order, { status: status as never, note }, { name: key.name, via: "mcp" });
        return o ? stripToken(o) : o;
      }),
  );

  return server;
}

/** The guest tracking token is a secret link; never hand it to an AI client. */
function stripToken<T extends { accessToken?: string }>(o: T): Omit<T, "accessToken"> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { accessToken, ...rest } = o;
  return rest;
}
