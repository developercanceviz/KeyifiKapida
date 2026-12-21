/**
 * Cart pricing, order placement and order management. Shared by the storefront
 * (buyer server actions), the admin panel and the MCP server.
 * Prices always come from the database at order time — never from the browser.
 */
import { z } from "zod";
import type { OrderStatus, PaymentMethod, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getSettings, type OrderSettings } from "@/lib/settings";
import { sendMail } from "@/lib/mail";
import { getSiteUrl } from "@/lib/site";
import { formatTry } from "@/lib/catalog/query";
import { normalizePhone, formatPhone } from "@/lib/customer/auth";
import { ORDER_STATUSES, PAYMENT_LABEL, STATUS_LABEL, orderNumber, type OrderStatusKey } from "./labels";

const round = (n: number) => Math.round(n * 100) / 100;
const dec = (v: { toString(): string } | null | undefined) => (v == null ? null : Number(v.toString()));

// ─── Cart quote ─────────────────────────────────────────────────────

export const cartItemInput = z.object({
  slug: z.string().trim().min(1).max(80),
  variant: z.string().trim().max(40),
  qty: z.number().int().min(1).max(99),
});
export const cartInput = z.array(cartItemInput).max(30, "Sepette en fazla 30 farklı ürün olabilir.");
export type CartItemInput = z.infer<typeof cartItemInput>;

export interface QuoteLine {
  slug: string;
  variant: string;
  qty: number;
  name: string;
  image: { src: string; alt: string } | null;
  unitPrice: number | null;
  lineTotal: number | null;
  /** false → product removed, unpublished, unavailable, or gram option gone */
  orderable: boolean;
  problem?: string;
  productId?: string;
}

export interface Quote {
  lines: QuoteLine[];
  subtotal: number;
  hasUnpricedItems: boolean;
  deliveryFee: number | null;
  total: number;
  /** Amount missing to reach the minimum order (only when every line is priced) */
  minOrderShortfall: number | null;
  settings: OrderSettings;
}

export async function quoteCart(raw: unknown): Promise<Quote> {
  const items = cartInput.parse(raw);
  const settings = (await getSettings()).orders;
  const slugs = Array.from(new Set(items.map((i) => i.slug)));
  const products = await prisma.product.findMany({
    where: { slug: { in: slugs } },
    include: { category: true, variants: true, images: { orderBy: { sortOrder: "asc" }, take: 1 } },
  });

  const lines: QuoteLine[] = items.map((i) => {
    const p = products.find((x) => x.slug === i.slug);
    const base = { slug: i.slug, variant: i.variant, qty: i.qty };
    if (!p || !p.published || !p.category.isActive) {
      return { ...base, name: p?.name ?? i.slug, image: null, unitPrice: null, lineTotal: null, orderable: false, problem: "Bu ürün artık satışta değil." };
    }
    const image = p.images[0] ? { src: p.images[0].url, alt: p.images[0].alt } : null;
    const v = p.variants.find((x) => x.label === i.variant);
    if (p.status === "UNAVAILABLE") return { ...base, name: p.name, image, unitPrice: null, lineTotal: null, orderable: false, problem: "Bu ürün şu anda satışta değil.", productId: p.id };
    if (!v) return { ...base, name: p.name, image, unitPrice: null, lineTotal: null, orderable: false, problem: "Seçilen gramaj artık mevcut değil.", productId: p.id };
    if (!v.available) return { ...base, name: p.name, image, unitPrice: null, lineTotal: null, orderable: false, problem: `${v.label} seçeneği şu anda yok.`, productId: p.id };
    const unitPrice = dec(v.priceTry);
    return { ...base, name: p.name, image, unitPrice, lineTotal: unitPrice == null ? null : round(unitPrice * i.qty), orderable: true, productId: p.id };
  });

  const ok = lines.filter((l) => l.orderable);
  const subtotal = round(ok.reduce((s, l) => s + (l.lineTotal ?? 0), 0));
  const hasUnpricedItems = ok.some((l) => l.unitPrice == null);
  const free = settings.freeDeliveryThreshold != null && !hasUnpricedItems && subtotal >= settings.freeDeliveryThreshold;
  const deliveryFee = settings.deliveryFee == null ? null : free ? 0 : settings.deliveryFee;
  const minOrderShortfall =
    settings.minOrderAmount != null && !hasUnpricedItems && subtotal < settings.minOrderAmount ? round(settings.minOrderAmount - subtotal) : null;
  return { lines, subtotal, hasUnpricedItems, deliveryFee, total: round(subtotal + (deliveryFee ?? 0)), minOrderShortfall, settings };
}

// ─── Place order ────────────────────────────────────────────────────

const addressFields = {
  fullName: z.string().trim().min(3, "Alıcı adı en az 3 karakter olmalı.").max(80),
  phone: z
    .string()
    .trim()
    .transform((v, ctx) => {
      const n = normalizePhone(v);
      if (!n) ctx.addIssue({ code: "custom", message: "Geçerli bir telefon numarası girin." });
      return n ?? "";
    }),
  city: z.string().trim().min(2, "İl girin.").max(40),
  district: z.string().trim().min(2, "İlçe girin.").max(60),
  neighbourhood: z.string().trim().min(2, "Mahalle girin.").max(80),
  line: z.string().trim().min(5, "Açık adresi (cadde, sokak, bina ve daire no) girin.").max(300),
};
export const addressInput = z.object({ title: z.string().trim().min(1).max(30).default("Ev"), ...addressFields, isDefault: z.boolean().default(false) });
export type AddressInput = z.input<typeof addressInput>;

export const placeOrderInput = z.object({
  items: cartInput.min(1, "Sepetiniz boş."),
  addressId: z.string().optional(),
  address: z.object(addressFields).optional(),
  saveAddress: z.boolean().default(false),
  payment: z.enum(["CASH_ON_DELIVERY", "CARD_ON_DELIVERY"]),
  note: z.string().trim().max(500).optional(),
  termsAccepted: z.boolean(),
});
export type PlaceOrderInput = z.input<typeof placeOrderInput>;

export class OrderError extends Error {}

export async function placeOrder(customer: { id: string; email: string; name: string }, raw: PlaceOrderInput) {
  const input = placeOrderInput.parse(raw);
  const quote = await quoteCart(input.items);
  const s = quote.settings;
  if (!s.enabled) throw new OrderError("Online sipariş şu anda kapalı. WhatsApp üzerinden sipariş verebilirsiniz.");
  if ((input.payment === "CASH_ON_DELIVERY" && !s.cash) || (input.payment === "CARD_ON_DELIVERY" && !s.card)) throw new OrderError("Seçilen ödeme yöntemi şu anda kullanılamıyor.");
  if (s.hasTerms && !input.termsAccepted) throw new OrderError("Siparişi tamamlamak için satış koşullarını onaylayın.");
  const bad = quote.lines.filter((l) => !l.orderable);
  if (bad.length) throw new OrderError(`Sepetinizdeki bazı ürünler artık sipariş edilemiyor: ${bad.map((l) => l.name).join(", ")}. Lütfen sepetinizi güncelleyin.`);
  if (quote.minOrderShortfall != null) throw new OrderError(`En az sipariş tutarı ${formatTry(s.minOrderAmount!)}. Sepetinize ${formatTry(quote.minOrderShortfall)} tutarında daha ürün ekleyin.`);

  // Abuse guard: at most 5 orders per buyer per hour.
  const lastHour = await prisma.order.count({ where: { customerId: customer.id, createdAt: { gte: new Date(Date.now() - 3600_000) } } });
  if (lastHour >= 5) throw new OrderError("Kısa sürede çok fazla sipariş verildi. Lütfen mağazamızla WhatsApp üzerinden iletişime geçin.");

  let addr: z.infer<z.ZodObject<typeof addressFields>>;
  if (input.addressId) {
    const a = await prisma.customerAddress.findFirst({ where: { id: input.addressId, customerId: customer.id } });
    if (!a) throw new OrderError("Seçilen adres bulunamadı.");
    addr = { fullName: a.fullName, phone: a.phone, city: a.city, district: a.district, neighbourhood: a.neighbourhood, line: a.line };
  } else if (input.address) {
    addr = input.address;
  } else throw new OrderError("Teslimat adresi gerekli.");

  const order = await prisma.$transaction(async (tx) => {
    if (!input.addressId && input.saveAddress) {
      const count = await tx.customerAddress.count({ where: { customerId: customer.id } });
      if (count < 10) await tx.customerAddress.create({ data: { customerId: customer.id, title: "Ev", ...addr, isDefault: count === 0 } });
    }
    return tx.order.create({
      data: {
        customerId: customer.id,
        paymentMethod: input.payment,
        customerName: addr.fullName,
        customerPhone: addr.phone,
        customerEmail: customer.email,
        city: addr.city,
        district: addr.district,
        neighbourhood: addr.neighbourhood,
        addressLine: addr.line,
        note: input.note || null,
        subtotal: quote.subtotal,
        deliveryFee: quote.deliveryFee,
        total: quote.total,
        hasUnpricedItems: quote.hasUnpricedItems,
        items: {
          create: quote.lines.map((l) => ({
            productId: l.productId ?? null,
            productSlug: l.slug,
            productName: l.name,
            variantLabel: l.variant,
            imageUrl: l.image?.src ?? null,
            unitPrice: l.unitPrice,
            quantity: l.qty,
            lineTotal: l.lineTotal,
          })),
        },
        events: { create: { status: "PENDING", actor: "müşteri", note: "Sipariş oluşturuldu" } },
      },
      include: { items: true },
    });
  });

  // Awaited: serverless functions may freeze after the response is sent.
  await notifyNewOrder(order.id);
  return { id: order.id, seq: order.seq, number: orderNumber(order.seq) };
}

// ─── Serialization ──────────────────────────────────────────────────

const orderInclude = { items: true, events: { orderBy: { createdAt: "asc" } } } satisfies Prisma.OrderInclude;
type OrderRow = Prisma.OrderGetPayload<{ include: typeof orderInclude }>;

export function serializeOrder(o: OrderRow) {
  return {
    id: o.id,
    seq: o.seq,
    number: orderNumber(o.seq),
    status: o.status as OrderStatusKey,
    paymentMethod: o.paymentMethod,
    customerId: o.customerId,
    customerName: o.customerName,
    customerPhone: o.customerPhone,
    customerPhoneDisplay: formatPhone(o.customerPhone),
    customerEmail: o.customerEmail,
    address: { city: o.city, district: o.district, neighbourhood: o.neighbourhood, line: o.addressLine },
    note: o.note,
    subtotal: dec(o.subtotal)!,
    deliveryFee: dec(o.deliveryFee),
    total: dec(o.total)!,
    hasUnpricedItems: o.hasUnpricedItems,
    adminNote: o.adminNote,
    cancelReason: o.cancelReason,
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
    items: o.items.map((i) => ({
      id: i.id,
      slug: i.productSlug,
      name: i.productName,
      variant: i.variantLabel,
      image: i.imageUrl,
      unitPrice: dec(i.unitPrice),
      qty: i.quantity,
      lineTotal: dec(i.lineTotal),
    })),
    events: o.events.map((e) => ({ status: e.status as OrderStatusKey, note: e.note, actor: e.actor, at: e.createdAt.toISOString() })),
  };
}
export type SerializedOrder = ReturnType<typeof serializeOrder>;

// ─── Buyer side ─────────────────────────────────────────────────────

export async function listCustomerOrders(customerId: string) {
  const rows = await prisma.order.findMany({ where: { customerId }, include: orderInclude, orderBy: { createdAt: "desc" }, take: 100 });
  return rows.map(serializeOrder);
}

export async function getCustomerOrder(customerId: string, seq: number) {
  const o = await prisma.order.findFirst({ where: { customerId, seq }, include: orderInclude });
  return o ? serializeOrder(o) : null;
}

export async function cancelOrderByCustomer(customerId: string, seq: number) {
  const o = await prisma.order.findFirst({ where: { customerId, seq } });
  if (!o) throw new OrderError("Sipariş bulunamadı.");
  if (o.status !== "PENDING") throw new OrderError("Sipariş onaylandıktan sonra iptal için lütfen mağazamızla iletişime geçin.");
  await prisma.order.update({
    where: { id: o.id },
    data: { status: "CANCELLED", cancelReason: "Müşteri iptal etti", events: { create: { status: "CANCELLED", actor: "müşteri", note: "Müşteri iptal etti" } } },
  });
  await notifyShop(`${orderNumber(o.seq)} müşteri tarafından iptal edildi`, `${orderNumber(o.seq)} numaralı sipariş müşteri tarafından iptal edildi.`);
}

export async function listAddresses(customerId: string) {
  return prisma.customerAddress.findMany({ where: { customerId }, orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] });
}

export async function saveAddress(customerId: string, raw: AddressInput, id?: string) {
  const input = addressInput.parse(raw);
  return prisma.$transaction(async (tx) => {
    if (id && !(await tx.customerAddress.findFirst({ where: { id, customerId } }))) throw new OrderError("Adres bulunamadı.");
    if (!id && (await tx.customerAddress.count({ where: { customerId } })) >= 10) throw new OrderError("En fazla 10 adres kaydedebilirsiniz.");
    const first = (await tx.customerAddress.count({ where: { customerId } })) === 0;
    const isDefault = input.isDefault || first;
    if (isDefault) await tx.customerAddress.updateMany({ where: { customerId }, data: { isDefault: false } });
    const data = { ...input, isDefault };
    return id ? tx.customerAddress.update({ where: { id }, data }) : tx.customerAddress.create({ data: { ...data, customerId } });
  });
}

export async function deleteAddress(customerId: string, id: string) {
  const a = await prisma.customerAddress.findFirst({ where: { id, customerId } });
  if (!a) throw new OrderError("Adres bulunamadı.");
  await prisma.customerAddress.delete({ where: { id } });
  if (a.isDefault) {
    const next = await prisma.customerAddress.findFirst({ where: { customerId }, orderBy: { createdAt: "asc" } });
    if (next) await prisma.customerAddress.update({ where: { id: next.id }, data: { isDefault: true } });
  }
}

export const profileInput = z.object({
  name: z.string().trim().min(3, "Ad soyad en az 3 karakter olmalı.").max(80),
  phone: addressFields.phone,
});

export async function updateProfile(customerId: string, raw: z.input<typeof profileInput>) {
  const input = profileInput.parse(raw);
  await prisma.customer.update({ where: { id: customerId }, data: input });
}

/**
 * KVKK: delete the account and saved addresses. Past orders are kept for the
 * shop's records (accounting) but are unlinked from the account.
 */
export async function deleteCustomerAccount(customerId: string) {
  await prisma.$transaction([prisma.order.updateMany({ where: { customerId }, data: { customerId: null } }), prisma.customer.delete({ where: { id: customerId } })]);
}

// ─── Admin side ─────────────────────────────────────────────────────

export interface OrderActor {
  name: string;
  via: "admin" | "mcp";
}

export async function listOrders(filter: { status?: string; q?: string; take?: number } = {}) {
  const where: Prisma.OrderWhereInput = {};
  if (filter.status && (ORDER_STATUSES as string[]).includes(filter.status)) where.status = filter.status as OrderStatus;
  else if (filter.status === "open") where.status = { in: ["PENDING", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY"] };
  const q = filter.q?.trim();
  if (q) {
    const seq = Number(q.replace(/^kk-?/i, ""));
    const digits = q.replace(/\D/g, "");
    where.OR = [
      ...(Number.isInteger(seq) && seq > 0 ? [{ seq }] : []),
      { customerName: { contains: q, mode: "insensitive" as const } },
      { customerEmail: { contains: q, mode: "insensitive" as const } },
      ...(digits.length >= 4 ? [{ customerPhone: { contains: digits } }] : []),
    ];
  }
  const rows = await prisma.order.findMany({ where, include: orderInclude, orderBy: { createdAt: "desc" }, take: Math.min(filter.take ?? 200, 500) });
  return rows.map(serializeOrder);
}

export async function orderCounts() {
  const rows = await prisma.order.groupBy({ by: ["status"], _count: { _all: true } });
  const counts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatusKey, number>;
  rows.forEach((r) => (counts[r.status as OrderStatusKey] = r._count._all));
  return counts;
}

export async function getOrderAdmin(idOrNumber: string) {
  const seq = Number(String(idOrNumber).replace(/^kk-?/i, ""));
  const o = await prisma.order.findFirst({
    where: { OR: [{ id: idOrNumber }, ...(Number.isInteger(seq) && seq > 0 ? [{ seq }] : [])] },
    include: orderInclude,
  });
  return o ? serializeOrder(o) : null;
}

export const statusUpdateInput = z.object({
  status: z.enum(ORDER_STATUSES as [OrderStatusKey, ...OrderStatusKey[]]),
  note: z.string().trim().max(500).optional(),
});

export async function updateOrderStatus(idOrNumber: string, raw: z.input<typeof statusUpdateInput>, actor: OrderActor) {
  const input = statusUpdateInput.parse(raw);
  const o = await getOrderAdmin(idOrNumber);
  if (!o) throw new OrderError("Sipariş bulunamadı.");
  if (o.status === input.status) return o;
  await prisma.order.update({
    where: { id: o.id },
    data: {
      status: input.status,
      ...(input.status === "CANCELLED" ? { cancelReason: input.note || "Mağaza iptal etti" } : {}),
      events: { create: { status: input.status, note: input.note || null, actor: actor.via === "mcp" ? `mcp:${actor.name}` : actor.name } },
    },
  });
  await prisma.auditLog.create({
    data: { actor: actor.name, via: actor.via, action: "status", entity: "order", entityId: o.id, summary: `${o.number}: ${STATUS_LABEL[o.status]} → ${STATUS_LABEL[input.status]}` },
  });
  await notifyCustomerStatus(o.id);
  return getOrderAdmin(o.id);
}

export async function setOrderAdminNote(id: string, note: string, actor: OrderActor) {
  const o = await prisma.order.update({ where: { id }, data: { adminNote: note.trim().slice(0, 1000) || null } });
  await prisma.auditLog.create({ data: { actor: actor.name, via: actor.via, action: "update", entity: "order", entityId: id, summary: `${orderNumber(o.seq)}: mağaza notu` } });
}

export async function listCustomers(q?: string) {
  const term = q?.trim();
  const rows = await prisma.customer.findMany({
    where: term ? { OR: [{ name: { contains: term, mode: "insensitive" } }, { email: { contains: term, mode: "insensitive" } }, { phone: { contains: term.replace(/\D/g, "") || term } }] } : {},
    include: { _count: { select: { orders: true } }, orders: { orderBy: { createdAt: "desc" }, take: 1, select: { createdAt: true } } },
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  return rows.map((c) => ({
    id: c.id,
    name: c.name,
    email: c.email,
    phone: formatPhone(c.phone),
    phoneRaw: c.phone,
    isActive: c.isActive,
    orders: c._count.orders,
    lastOrderAt: c.orders[0]?.createdAt.toISOString() ?? null,
    createdAt: c.createdAt.toISOString(),
  }));
}

export async function setCustomerActive(id: string, isActive: boolean, actor: OrderActor) {
  const c = await prisma.customer.update({ where: { id }, data: { isActive, ...(isActive ? {} : { sessionVersion: { increment: 1 } }) } });
  await prisma.auditLog.create({ data: { actor: actor.name, via: actor.via, action: "update", entity: "customer", entityId: id, summary: `${c.email} ${isActive ? "aktif" : "pasif"}` } });
}

// ─── Notifications (only when e-mail is configured) ─────────────────

function orderText(o: SerializedOrder) {
  const lines = o.items.map((i) => `- ${i.name} (${i.variant}) × ${i.qty}${i.lineTotal != null ? ` — ${formatTry(i.lineTotal)}` : " — fiyat teyit edilecek"}`).join("\n");
  const fee = o.deliveryFee == null ? "Teslimat ücreti: mağaza tarafından bildirilecek" : `Teslimat: ${formatTry(o.deliveryFee)}`;
  return `${lines}\n\nAra toplam: ${formatTry(o.subtotal)}\n${fee}\nToplam: ${formatTry(o.total)}${o.hasUnpricedItems ? " + fiyatı teyit edilecek ürünler" : ""}\nÖdeme: ${PAYMENT_LABEL[o.paymentMethod]}\n\nTeslimat adresi:\n${o.customerName} · ${o.customerPhoneDisplay}\n${o.address.neighbourhood}, ${o.address.line}\n${o.address.district} / ${o.address.city}${o.note ? `\n\nNot: ${o.note}` : ""}`;
}

async function notifyShop(subject: string, text: string) {
  const s = await prisma.storeSettings.findUnique({ where: { id: 1 }, select: { orderNotifyEmail: true } });
  if (s?.orderNotifyEmail) await sendMail(s.orderNotifyEmail, subject, text);
}

async function notifyNewOrder(id: string) {
  try {
    const o = await getOrderAdmin(id);
    if (!o) return;
    const site = getSiteUrl();
    await sendMail(
      o.customerEmail,
      `Siparişiniz alındı (${o.number}) — Keyf-i Kuruyemiş`,
      `Merhaba ${o.customerName},\n\n${o.number} numaralı siparişiniz alındı. Mağazamız siparişinizi onayladığında size haber verilecek.\n\n${orderText(o)}${site ? `\n\nSiparişinizi takip edin: ${site}/hesabim/siparisler/${o.seq}` : ""}`,
    );
    await notifyShop(`Yeni sipariş ${o.number} — ${formatTry(o.total)}`, `${orderText(o)}${site ? `\n\nYönetim: ${site}/admin/siparisler/${o.id}` : ""}`);
  } catch (e) {
    console.error("[orders] notify new", e);
  }
}

async function notifyCustomerStatus(id: string) {
  try {
    const o = await getOrderAdmin(id);
    if (!o) return;
    const site = getSiteUrl();
    const last = o.events[o.events.length - 1];
    await sendMail(
      o.customerEmail,
      `Sipariş ${o.number}: ${STATUS_LABEL[o.status]}`,
      `Merhaba ${o.customerName},\n\n${o.number} numaralı siparişinizin durumu: ${STATUS_LABEL[o.status]}.${last?.note ? `\nNot: ${last.note}` : ""}${site ? `\n\nAyrıntılar: ${site}/hesabim/siparisler/${o.seq}` : ""}`,
    );
  } catch (e) {
    console.error("[orders] notify status", e);
  }
}

export type { PaymentMethod };
