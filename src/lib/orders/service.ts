/**
 * Cart pricing, order placement and order management. Shared by the storefront
 * (buyer server actions), the admin panel and the MCP server.
 * Prices always come from the database at order time — never from the browser.
 */
import { effectivePrice } from "@/lib/catalog/pricing";
import { z } from "zod";
import { Prisma, type OrderStatus, type PaymentMethod } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getSettings, type OrderSettings } from "@/lib/settings";
import { sendMail } from "@/lib/mail";
import { getSiteUrl } from "@/lib/site";
import { formatTry } from "@/lib/catalog/query";
import { normalizePhone, formatPhone } from "@/lib/customer/auth";
import { listZones, reserveSlot, SlotError } from "@/lib/delivery/service";
import { DELIVERY_CITY, matchZone, norm, zoneFee } from "@/lib/delivery/shared";
import { CHECKOUT_DOCS, renderLegal, sectionsToText } from "@/lib/legal/pages";
import { contractVars, getLegalPage } from "@/lib/legal/service";
import { CUSTOMER_STATUS_LABEL, OPEN_STATUSES, ORDER_STATUSES, PICKUP_ZONE_NAME, STATUS_LABEL, formatDeliveryWindow, orderExtras, orderNumber, paymentText, type OrderStatusKey } from "./labels";
import { CouponError, evaluateCoupon, type AppliedCoupon } from "./coupons";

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
  /** false → removed, unpublished, out of stock, gram option gone or no price */
  orderable: boolean;
  problem?: string;
  productId?: string;
}

export interface QuoteDestination {
  district: string;
  neighbourhood: string;
}

export interface QuoteOptions {
  /** Pick up at the shop: no address, no delivery fee */
  pickup?: boolean;
  couponCode?: string | null;
  giftWrap?: boolean;
  /** Signed-in buyer, for the per-buyer coupon rules */
  customerId?: string | null;
  /** Contact phone typed at checkout (normalised 90…); lets the quote apply the
   * same per-buyer coupon rules (first order, uses per buyer) as order placement */
  phone?: string | null;
}

export interface Quote {
  lines: QuoteLine[];
  subtotal: number;
  /** Zone of the given address; null when no address was given or it is outside the delivery area */
  zone: { id: string; name: string } | null;
  /** An address was given and no zone covers it */
  outOfArea: boolean;
  /** null until an address in the delivery area is known */
  deliveryFee: number | null;
  /** Fee range over all zones, shown before an address is chosen */
  feeRange: { min: number; max: number } | null;
  total: number;
  minOrderAmount: number | null;
  /** Amount missing to reach the minimum order */
  minOrderShortfall: number | null;
  /** Free-delivery threshold of the chosen zone */
  freeDeliveryThreshold: number | null;
  /** Pick up at the shop (only when the shop offers it) */
  pickup: boolean;
  coupon: AppliedCoupon | null;
  /** Why the typed code was not applied */
  couponError: string | null;
  discount: number;
  /** Gift wrap chosen: its fee (0 = free); null = not chosen */
  giftWrapFee: number | null;
  settings: OrderSettings;
}

export async function quoteCart(raw: unknown, dest?: QuoteDestination | null, opts: QuoteOptions = {}): Promise<Quote> {
  const items = cartInput.parse(raw);
  const [settings, zones] = await Promise.all([getSettings().then((s) => s.orders), listZones(true)]);
  const slugs = Array.from(new Set(items.map((i) => i.slug)));
  const products = await prisma.product.findMany({
    where: { slug: { in: slugs } },
    include: { category: true, variants: true, images: { where: { kind: "image" }, orderBy: { sortOrder: "asc" }, take: 1 } },
  });

  const lines: QuoteLine[] = items.map((i) => {
    const p = products.find((x) => x.slug === i.slug);
    const base = { slug: i.slug, variant: i.variant, qty: i.qty };
    if (!p || !p.published || !p.category.isActive) {
      return { ...base, name: p?.name ?? i.slug, image: null, unitPrice: null, lineTotal: null, orderable: false, problem: "Bu ürün artık satışta değil." };
    }
    const image = p.images[0] ? { src: p.images[0].url, alt: p.images[0].alt } : null;
    const v = p.variants.find((x) => x.label === i.variant);
    const no = (problem: string) => ({ ...base, name: p.name, image, unitPrice: null, lineTotal: null, orderable: false, problem, productId: p.id });
    if (p.status === "UNAVAILABLE") return no("Bu ürün şu anda stokta yok.");
    if (!v) return no("Seçilen gramaj artık mevcut değil.");
    if (!v.available) return no(`${v.label} seçeneği şu anda stokta yok.`);
    // Same rule as the shop pages: the sale price while a sale is running.
    const unitPrice = effectivePrice({ priceTry: dec(v.priceTry), salePriceTry: dec(v.salePriceTry), saleStartsAt: v.saleStartsAt, saleEndsAt: v.saleEndsAt }).price;
    if (unitPrice == null) return no("Bu seçeneğin fiyatı belirtilmemiş; WhatsApp’tan sorabilirsiniz.");
    return { ...base, name: p.name, image, unitPrice, lineTotal: round(unitPrice * i.qty), orderable: true, productId: p.id };
  });

  const subtotal = round(lines.filter((l) => l.orderable).reduce((s, l) => s + (l.lineTotal ?? 0), 0));
  const pickup = !!opts.pickup && settings.pickup.enabled;
  const zone = !pickup && dest ? matchZone(zones, dest.district, dest.neighbourhood) : null;
  const outOfArea = !pickup && !!dest && !!dest.district.trim() && !zone;
  const deliveryFee = pickup ? 0 : zone ? zoneFee(zone, subtotal) : null;
  const fees = zones.map((z) => z.fee);
  const minOrderAmount = pickup ? settings.minOrderAmount : (zone?.minOrderAmount ?? settings.minOrderAmount);
  const minOrderShortfall = minOrderAmount != null && subtotal < minOrderAmount ? round(minOrderAmount - subtotal) : null;
  let coupon: AppliedCoupon | null = null;
  let couponError: string | null = null;
  if (opts.couponCode?.trim() && subtotal > 0) {
    try {
      const buyer = opts.customerId || opts.phone ? { customerId: opts.customerId ?? undefined, phone: opts.phone ?? undefined } : undefined;
      coupon = await evaluateCoupon(prisma, opts.couponCode, subtotal, buyer);
    } catch (e) {
      if (!(e instanceof CouponError)) throw e;
      couponError = e.message;
    }
  }
  const discount = coupon?.discount ?? 0;
  const giftWrapFee = opts.giftWrap && settings.giftWrap.enabled ? settings.giftWrap.fee : null;
  return {
    lines,
    subtotal,
    zone: zone ? { id: zone.id, name: zone.name } : null,
    outOfArea,
    deliveryFee,
    feeRange: fees.length ? { min: Math.min(...fees), max: Math.max(...fees) } : null,
    total: round(subtotal - discount + (deliveryFee ?? 0) + (giftWrapFee ?? 0)),
    minOrderAmount,
    minOrderShortfall,
    freeDeliveryThreshold: zone?.freeDeliveryThreshold ?? null,
    pickup,
    coupon,
    couponError,
    discount,
    giftWrapFee,
    settings,
  };
}

// ─── Place order ────────────────────────────────────────────────────

const phoneField = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const n = normalizePhone(v);
    if (!n) ctx.addIssue({ code: "custom", message: "Geçerli bir telefon numarası girin." });
    return n ?? "";
  });

const optPart = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => v || null);

const addressFields = {
  fullName: z.string().trim().min(3, "Alıcı adı en az 3 karakter olmalı.").max(80),
  phone: phoneField,
  city: z.string().trim().min(2, "İl girin.").max(40),
  district: z.string().trim().min(2, "İlçe seçin.").max(60),
  neighbourhood: z.string().trim().min(2, "Mahalle girin.").max(80),
  /** Single-line address; built from the parts below when a street is given */
  line: z.string().trim().max(300).optional().default(""),
  street: optPart(160),
  buildingNo: optPart(20),
  floor: optPart(20),
  flat: optPart(20),
  directions: optPart(200),
};

type AddressParts = { line: string; street: string | null; buildingNo: string | null; floor: string | null; flat: string | null; directions: string | null };

/** "Cemil Çiçek Cd. No:21 Kat:2 D:5 — eczanenin yanı" */
export function composeAddressLine(a: Omit<AddressParts, "line">): string {
  if (!a.street) return "";
  const main = [a.street, a.buildingNo && `No:${a.buildingNo}`, a.floor && `Kat:${a.floor}`, a.flat && `D:${a.flat}`].filter(Boolean).join(" ");
  return [main, a.directions].filter(Boolean).join(" — ");
}

function withLine<T extends AddressParts>(a: T, ctx: z.RefinementCtx): T {
  if (a.street && !a.buildingNo) ctx.addIssue({ code: "custom", path: ["buildingNo"], message: "Bina numarasını yazın." });
  const line = a.street ? composeAddressLine(a) : a.line;
  if (line.length < 5) ctx.addIssue({ code: "custom", path: ["street"], message: "Cadde/sokak ve bina numarasını yazın." });
  return { ...a, line };
}

const addressObject = z.object(addressFields).transform(withLine);
export const addressInput = z.object({ title: z.string().trim().min(1).max(30).default("Ev"), ...addressFields, isDefault: z.boolean().default(false) }).transform(withLine);
export type AddressInput = z.input<typeof addressInput>;

export const placeOrderInput = z.object({
  items: cartInput.min(1, "Sepetiniz boş."),
  addressId: z.string().optional(),
  address: addressObject.optional(),
  saveAddress: z.boolean().default(false),
  /** Name for the saved address: Ev, İş or Diğer */
  addressTitle: z.enum(["Ev", "İş", "Diğer"]).optional(),
  payment: z.enum(["CASH_ON_DELIVERY", "CARD_ON_DELIVERY"], { errorMap: () => ({ message: "Ödeme yöntemi seçin." }) }),
  slot: z.string().min(1, "Teslimat günü ve saatini seçin.").max(20),
  note: z.string().trim().max(500).optional(),
  /** Card message when the order is a gift */
  giftNote: z.string().trim().max(200).optional(),
  giftWrap: z.boolean().default(false),
  couponCode: z.string().trim().max(40).optional(),
  /** DELIVERY: to the address; PICKUP: buyer collects at the shop (needs contact) */
  fulfillment: z.enum(["DELIVERY", "PICKUP"]).default("DELIVERY"),
  contact: z.object({ fullName: addressFields.fullName, phone: phoneField }).optional(),
  /** Pre-information form + distance sales contract read and accepted */
  contractsAccepted: z.boolean(),
  /** Client-generated per checkout; a repeated submit returns the same order */
  idempotencyKey: z.string().regex(/^[A-Za-z0-9-]{16,64}$/, "Geçersiz istek."),
  /** Guest checkout only */
  guest: z
    .object({
      email: z.string().trim().toLowerCase().email("Geçerli bir e-posta adresi girin.").max(160),
      kvkk: z.literal(true, { errorMap: () => ({ message: "KVKK aydınlatma metnini okuduğunuzu onaylayın." }) }),
    })
    .optional(),
});
export type PlaceOrderInput = z.input<typeof placeOrderInput>;

export class OrderError extends Error {}

type Buyer = { id: string; email: string; name: string } | null;

export async function placeOrder(customer: Buyer, raw: PlaceOrderInput, ctx: { ip: string } = { ip: "local" }) {
  const input = placeOrderInput.parse(raw);

  // A double click or a retry after a lost response returns the first order.
  const existing = await prisma.order.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
  if (existing) {
    if (customer ? existing.customerId !== customer.id : !existing.guest) throw new OrderError("Geçersiz istek.");
    return { id: existing.id, seq: existing.seq, number: orderNumber(existing.seq), accessToken: existing.accessToken, duplicate: true };
  }

  if (!customer && !input.guest) throw new OrderError("Üye olmadan sipariş için e-posta adresinizi girin.");

  const settings = await getSettings();
  const pickup = input.fulfillment === "PICKUP";
  let addr: z.output<typeof addressObject>;
  if (pickup) {
    if (!settings.orders.pickup.enabled) throw new OrderError("Mağazadan teslim şu anda kullanılamıyor. Lütfen adrese teslimatı seçin.");
    const who = input.contact ?? (input.address ? { fullName: input.address.fullName, phone: input.address.phone } : null);
    if (!who) throw new OrderError("Adınızı ve telefonunuzu yazın.");
    const st = settings.address;
    addr = {
      fullName: who.fullName,
      phone: who.phone,
      city: st.city,
      district: st.district,
      neighbourhood: st.neighbourhood.replace(/\s*Mah(\.|allesi)?\s*$/i, ""),
      line: st.street?.trim() || "Mağaza",
      street: null,
      buildingNo: null,
      floor: null,
      flat: null,
      directions: null,
    };
  } else if (input.addressId) {
    if (!customer) throw new OrderError("Teslimat adresi gerekli.");
    const a = await prisma.customerAddress.findFirst({ where: { id: input.addressId, customerId: customer.id } });
    if (!a) throw new OrderError("Seçilen adres bulunamadı.");
    addr = {
      fullName: a.fullName,
      phone: a.phone,
      city: a.city,
      district: a.district,
      neighbourhood: a.neighbourhood,
      line: a.line,
      street: a.street,
      buildingNo: a.buildingNo,
      floor: a.floor,
      flat: a.flat,
      directions: a.directions,
    };
  } else if (input.address) {
    addr = input.address;
  } else throw new OrderError("Teslimat adresi gerekli.");

  if (!pickup && norm(addr.city) !== norm(DELIVERY_CITY)) throw new OrderError(`Şu anda yalnızca ${DELIVERY_CITY} içine teslimat yapıyoruz.`);
  const quote = await quoteCart(
    input.items,
    pickup ? null : { district: addr.district, neighbourhood: addr.neighbourhood },
    { pickup, couponCode: input.couponCode, giftWrap: input.giftWrap, customerId: customer?.id },
  );
  const s = quote.settings;
  if (!s.enabled) throw new OrderError("Online sipariş şu anda kapalı. WhatsApp üzerinden sipariş verebilirsiniz.");
  if ((input.payment === "CASH_ON_DELIVERY" && !s.cash) || (input.payment === "CARD_ON_DELIVERY" && !s.card)) throw new OrderError("Seçilen ödeme yöntemi şu anda kullanılamıyor.");
  const bad = quote.lines.filter((l) => !l.orderable);
  if (bad.length) throw new OrderError(`Sepetinizdeki bazı ürünler sipariş edilemiyor: ${bad.map((l) => l.name).join(", ")}. Lütfen sepetinizi güncelleyin.`);
  if (quote.couponError) throw new OrderError(quote.couponError);
  if (!pickup && (!quote.zone || quote.deliveryFee == null))
    throw new OrderError(`${addr.neighbourhood}, ${addr.district} teslimat bölgemizin dışında. Teslimat bölgelerimizi sipariş sayfasında görebilirsiniz.`);
  if (quote.minOrderShortfall != null) throw new OrderError(`${pickup ? "Siparişte" : "Bu bölge için"} en az sipariş tutarı ${formatTry(quote.minOrderAmount!)}. Sepetinize ${formatTry(quote.minOrderShortfall)} tutarında daha ürün ekleyin.`);
  if (!input.contractsAccepted) throw new OrderError("Siparişi tamamlamak için Ön Bilgilendirme Formu ve Mesafeli Satış Sözleşmesi’ni onaylayın.");

  // Abuse guard: at most 5 orders per hour per account, or per phone and per IP for guests.
  const hourAgo = new Date(Date.now() - 3600_000);
  const recent = customer
    ? await prisma.order.count({ where: { customerId: customer.id, createdAt: { gte: hourAgo } } })
    : Math.max(
        await prisma.order.count({ where: { guest: true, customerPhone: addr.phone, createdAt: { gte: hourAgo } } }),
        await prisma.loginAttempt.count({ where: { key: `order:ip:${ctx.ip}`, createdAt: { gte: hourAgo } } }),
      );
  if (recent >= 5) throw new OrderError("Kısa sürede çok fazla sipariş verildi. Lütfen mağazamızla WhatsApp üzerinden iletişime geçin.");

  const docs = await Promise.all(CHECKOUT_DOCS.map((slug) => getLegalPage(slug)));
  if (docs.some((d) => !d || !d.sections.length)) throw new OrderError("Online sipariş şu anda kapalı. WhatsApp üzerinden sipariş verebilirsiniz.");
  const email = customer?.email ?? input.guest!.email;
  const addressText = pickup
    ? `Mağazadan teslim alınacak: ${settings.shortAddress}`
    : `${addr.neighbourhood} Mah., ${addr.line}, ${addr.district} / ${addr.city}`;

  let order;
  try {
    order = await prisma.$transaction(async (tx) => {
      const slot = await reserveSlot(tx, input.slot, undefined, { pickup });
      // Coupon limits are checked again with the buyer known, one order at a time per code.
      let discount = 0;
      let couponCode: string | null = null;
      if (quote.coupon) {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`coupon:${quote.coupon.code}`}))`;
        const c = await evaluateCoupon(tx, quote.coupon.code, quote.subtotal, { customerId: customer?.id, phone: addr.phone });
        discount = c.discount;
        couponCode = c.code;
      }
      const total = round(quote.subtotal - discount + (quote.deliveryFee ?? 0) + (quote.giftWrapFee ?? 0));
      if (!pickup && customer && !input.addressId && input.saveAddress) {
        const count = await tx.customerAddress.count({ where: { customerId: customer.id } });
        if (count < 10) await tx.customerAddress.create({ data: { customerId: customer.id, title: input.addressTitle ?? "Ev", ...addr, isDefault: count === 0 } });
      }
      if (!customer) await tx.loginAttempt.create({ data: { key: `order:ip:${ctx.ip}`, success: true } });
      const created = await tx.order.create({
        data: {
          customerId: customer?.id ?? null,
          guest: !customer,
          idempotencyKey: input.idempotencyKey,
          paymentMethod: input.payment,
          customerName: addr.fullName,
          customerPhone: addr.phone,
          customerEmail: email,
          city: addr.city,
          district: addr.district,
          neighbourhood: addr.neighbourhood,
          addressLine: addr.line,
          note: input.note || null,
          giftNote: input.giftNote || null,
          giftWrap: quote.giftWrapFee != null,
          giftWrapFee: quote.giftWrapFee,
          fulfillment: pickup ? "PICKUP" : "DELIVERY",
          couponCode,
          discount,
          deliveryZoneName: pickup ? PICKUP_ZONE_NAME : quote.zone!.name,
          deliveryDate: slot.deliveryDate,
          slotStart: slot.slotStart,
          slotEnd: slot.slotEnd,
          subtotal: quote.subtotal,
          deliveryFee: quote.deliveryFee,
          total,
          hasUnpricedItems: false,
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
          events: { create: { status: "PENDING", actor: customer ? "müşteri" : "misafir", note: "Sipariş oluşturuldu" } },
        },
      });
      // Exact texts the buyer accepted, filled in with this order's details (kept ≥ 3 years).
      const vars = contractVars({
        seller: settings.seller,
        sellerPhone: settings.phone?.display ?? settings.whatsappDisplay,
        buyer: { name: addr.fullName, phone: formatPhone(addr.phone), email },
        address: addressText,
        deliveryWindow: formatDeliveryWindow(slot.date, slot.slotStart, slot.slotEnd),
        lines: quote.lines.map((l) => ({ name: l.name, variant: l.variant, qty: l.qty, unitPrice: l.unitPrice, lineTotal: l.lineTotal })),
        extras: orderExtras({ couponCode, discount, giftWrapFee: quote.giftWrapFee }),
        subtotal: quote.subtotal,
        deliveryFee: pickup ? null : quote.deliveryFee,
        total,
        payment: paymentText(input.payment, pickup),
        orderNumber: orderNumber(created.seq),
        orderDate: new Intl.DateTimeFormat("tr-TR", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Istanbul" }).format(created.createdAt),
      });
      await tx.orderDocument.createMany({
        data: docs.map((d) => ({ orderId: created.id, slug: d!.slug, title: d!.title, content: sectionsToText(d!.title, renderLegal(d!.sections, vars)), version: new Date(d!.updatedAt!) })),
      });
      return created;
    });
  } catch (e) {
    if (e instanceof SlotError || e instanceof CouponError) throw new OrderError(e.message);
    // Two identical submits at the same moment: the second hits the unique key.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      const o = await prisma.order.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
      if (o) return { id: o.id, seq: o.seq, number: orderNumber(o.seq), accessToken: o.accessToken, duplicate: true };
    }
    throw e;
  }

  // Awaited: serverless functions may freeze after the response is sent.
  await notifyNewOrder(order.id);
  return { id: order.id, seq: order.seq, number: orderNumber(order.seq), accessToken: order.accessToken, duplicate: false };
}

// ─── Serialization ──────────────────────────────────────────────────

const orderInclude = {
  items: true,
  events: { orderBy: { createdAt: "asc" } },
  documents: { select: { id: true, slug: true, title: true, acceptedAt: true }, orderBy: { slug: "asc" } },
} satisfies Prisma.OrderInclude;
type OrderRow = Prisma.OrderGetPayload<{ include: typeof orderInclude }>;

export function serializeOrder(o: OrderRow) {
  return {
    id: o.id,
    seq: o.seq,
    number: orderNumber(o.seq),
    status: o.status as OrderStatusKey,
    paymentMethod: o.paymentMethod,
    customerId: o.customerId,
    guest: o.guest,
    accessToken: o.accessToken,
    customerName: o.customerName,
    customerPhone: o.customerPhone,
    customerPhoneDisplay: formatPhone(o.customerPhone),
    customerEmail: o.customerEmail,
    address: { city: o.city, district: o.district, neighbourhood: o.neighbourhood, line: o.addressLine },
    note: o.note,
    giftNote: o.giftNote,
    giftWrap: o.giftWrap,
    giftWrapFee: dec(o.giftWrapFee),
    pickup: o.fulfillment === "PICKUP",
    couponCode: o.couponCode,
    discount: dec(o.discount) ?? 0,
    paymentText: paymentText(o.paymentMethod, o.fulfillment === "PICKUP"),
    delivery: {
      zone: o.deliveryZoneName,
      date: o.deliveryDate.toISOString().slice(0, 10),
      start: o.slotStart,
      end: o.slotEnd,
      label: formatDeliveryWindow(o.deliveryDate.toISOString().slice(0, 10), o.slotStart, o.slotEnd),
    },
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
    documents: o.documents.map((d) => ({ id: d.id, slug: d.slug, title: d.title, acceptedAt: d.acceptedAt.toISOString() })),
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

/** Order tracking without an account: the unguessable link sent after checkout. */
export async function getOrderByToken(token: string) {
  if (!/^[a-z0-9]{20,40}$/i.test(token)) return null;
  const o = await prisma.order.findUnique({ where: { accessToken: token }, include: orderInclude });
  return o ? serializeOrder(o) : null;
}

/** Full text of an accepted contract; only for the order's owner (account or tracking link) or admins. */
export async function getOrderDocument(orderId: string, docId: string) {
  return prisma.orderDocument.findFirst({ where: { id: docId, orderId } });
}

export async function cancelOrderByToken(token: string) {
  const o = await prisma.order.findUnique({ where: { accessToken: token } });
  if (!o) throw new OrderError("Sipariş bulunamadı.");
  return cancelOrderByCustomer(o.customerId, o.seq, o.customerId ? "müşteri" : "misafir");
}

export async function cancelOrderByCustomer(customerId: string | null, seq: number, actor = "müşteri") {
  const o = await prisma.order.findFirst({ where: { customerId, seq } });
  if (!o) throw new OrderError("Sipariş bulunamadı.");
  if (o.status !== "PENDING") throw new OrderError("Sipariş hazırlanmaya başladıktan sonra iptal için lütfen mağazamızla iletişime geçin.");
  await prisma.order.update({
    where: { id: o.id },
    data: { status: "CANCELLED", cancelReason: "Müşteri iptal etti", events: { create: { status: "CANCELLED", actor, note: "Müşteri iptal etti" } } },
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
  else if (filter.status === "open") where.status = { in: OPEN_STATUSES };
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

/**
 * Courier sheet and day-end totals for one delivery date. Cancelled / returned
 * orders are left out of the run list; delivered orders give the money collected.
 */
export async function courierDay(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new OrderError("Geçersiz tarih.");
  const rows = await prisma.order.findMany({
    where: { deliveryDate: new Date(`${date}T00:00:00Z`) },
    include: orderInclude,
    orderBy: [{ slotStart: "asc" }, { district: "asc" }, { neighbourhood: "asc" }, { seq: "asc" }],
  });
  const orders = rows.map(serializeOrder);
  const run = orders.filter((o) => o.status !== "CANCELLED" && o.status !== "RETURNED");
  const sum = (l: SerializedOrder[], m: PaymentMethod) => round(l.filter((o) => o.paymentMethod === m).reduce((t, o) => t + o.total, 0));
  const delivered = orders.filter((o) => o.status === "DELIVERED");
  const pending = run.filter((o) => o.status !== "DELIVERED");
  return {
    date,
    run,
    excluded: orders.filter((o) => !run.includes(o)),
    expected: { cash: sum(run, "CASH_ON_DELIVERY"), card: sum(run, "CARD_ON_DELIVERY"), count: run.length },
    collected: { cash: sum(delivered, "CASH_ON_DELIVERY"), card: sum(delivered, "CARD_ON_DELIVERY"), count: delivered.length },
    outstanding: { cash: sum(pending, "CASH_ON_DELIVERY"), card: sum(pending, "CARD_ON_DELIVERY"), count: pending.length },
  };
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
  const lines = o.items.map((i) => `- ${i.name} (${i.variant}) × ${i.qty}${i.lineTotal != null ? ` — ${formatTry(i.lineTotal)}` : ""}`).join("\n");
  const fee = o.pickup ? "Teslim: Mağazadan teslim alınacak\n" : o.deliveryFee == null ? "" : `Teslimat (${o.delivery.zone}): ${o.deliveryFee === 0 ? "Ücretsiz" : formatTry(o.deliveryFee)}\n`;
  const extras = orderExtras(o)
    .map((x) => `${x.label}: ${x.amount < 0 ? `-${formatTry(-x.amount)}` : x.amount === 0 ? "Ücretsiz" : formatTry(x.amount)}\n`)
    .join("");
  const where = o.pickup
    ? `Teslim alacak kişi:\n${o.customerName} · ${o.customerPhoneDisplay}\nMağazadan teslim: ${o.address.neighbourhood} Mah., ${o.address.line}, ${o.address.district} / ${o.address.city}`
    : `Teslimat adresi:\n${o.customerName} · ${o.customerPhoneDisplay}\n${o.address.neighbourhood} Mah., ${o.address.line}\n${o.address.district} / ${o.address.city}`;
  const gift = o.giftWrap || o.giftNote ? `\n\nHediye${o.giftWrap ? " paketi" : ""}${o.giftNote ? `: “${o.giftNote}”` : ""}` : "";
  return `${lines}\n\nAra toplam: ${formatTry(o.subtotal)}\n${extras}${fee}Toplam: ${formatTry(o.total)}\nÖdeme: ${o.paymentText}\n${o.pickup ? "Teslim alma" : "Teslimat"} zamanı: ${o.delivery.label}\n\n${where}${gift}${o.note ? `\n\nNot: ${o.note}` : ""}`;
}

/** Where the buyer follows the order: account page, or the private link for guests. */
export function trackingPath(o: Pick<SerializedOrder, "guest" | "customerId" | "seq" | "accessToken">) {
  return o.customerId ? `/hesabim/siparisler/${o.seq}` : `/siparis-takip/${o.accessToken}`;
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
    const docs = await prisma.orderDocument.findMany({ where: { orderId: id }, orderBy: { slug: "asc" } });
    const attached = docs.map((d) => `\n\n${"─".repeat(40)}\n${d.content}`).join("");
    await sendMail(
      o.customerEmail,
      `Siparişiniz alındı (${o.number}) — Keyfi Kapıda`,
      `Merhaba ${o.customerName},\n\n${o.number} numaralı siparişiniz alındı. ${o.pickup ? "Ödemeyi siparişinizi mağazadan teslim alırken, mağazada yapacaksınız" : "Ödemeyi teslimatta yapacaksınız"}; mağazamız siparişinizi hazırlamaya başladığında size haber verilecek.\n\n${orderText(o)}${
        site ? `\n\nSiparişinizi takip edin: ${site}${trackingPath(o)}` : ""
      }${docs.length ? `\n\nSipariş sırasında onayladığınız metinler aşağıdadır. Bu e-postayı saklamanızı öneririz.${attached}` : ""}`,
    );
    await notifyShop(`Yeni sipariş ${o.number} — ${formatTry(o.total)}`, `${o.guest ? "Üye olmadan verilen sipariş\n\n" : ""}${orderText(o)}${site ? `\n\nYönetim: ${site}/admin/siparisler/${o.id}` : ""}`);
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
      `Sipariş ${o.number}: ${CUSTOMER_STATUS_LABEL[o.status]}`,
      `Merhaba ${o.customerName},\n\n${o.number} numaralı siparişinizin durumu: ${CUSTOMER_STATUS_LABEL[o.status]}.${last?.note ? `\nNot: ${last.note}` : ""}${site ? `\n\nAyrıntılar: ${site}${trackingPath(o)}` : ""}`,
    );
  } catch (e) {
    console.error("[orders] notify status", e);
  }
}

export type { PaymentMethod };
