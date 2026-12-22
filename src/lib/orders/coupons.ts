/**
 * Discount coupons: checked when the cart is priced and again (with the buyer
 * known) inside the order transaction. Usage is counted from orders, so a
 * cancelled or returned order gives the use back.
 */
import { z } from "zod";
import type { Coupon, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { formatTry } from "@/lib/catalog/query";

const round = (n: number) => Math.round(n * 100) / 100;
const num = (v: { toString(): string } | null | undefined) => (v == null ? null : Number(v.toString()));
const NOT_COUNTED = ["CANCELLED", "RETURNED"] as const;

export const normalizeCode = (c: string) =>
  c
    .trim()
    .toLocaleUpperCase("tr-TR")
    .replace(/İ/g, "I")
    .replace(/[^A-Z0-9ĞÜŞÖÇ_-]/g, "");

export class CouponError extends Error {}

export interface AppliedCoupon {
  code: string;
  description: string;
  /** "%10 indirim" / "₺50 indirim" */
  label: string;
  discount: number;
}

export function couponLabel(c: Pick<Coupon, "type" | "value" | "maxDiscount">): string {
  const v = num(c.value)!;
  if (c.type === "PERCENT") {
    const max = num(c.maxDiscount);
    return `%${v.toLocaleString("tr-TR")} indirim${max != null ? ` (en fazla ${formatTry(max)})` : ""}`;
  }
  return `${formatTry(v)} indirim`;
}

type Db = Prisma.TransactionClient | typeof prisma;

/** Buyer identity for per-buyer limits; phone is the guest key. */
export interface CouponBuyer {
  customerId?: string | null;
  phone?: string | null;
}

/**
 * Validates a code for a subtotal and returns the discount. With a buyer, also
 * checks the per-buyer and first-order rules (the quote has no buyer for guests;
 * placeOrder checks again with the phone number).
 */
export async function evaluateCoupon(db: Db, rawCode: string, subtotal: number, buyer?: CouponBuyer, now: Date = new Date()): Promise<AppliedCoupon> {
  const code = normalizeCode(rawCode);
  if (!code) throw new CouponError("Kupon kodunu yazın.");
  const c = await db.coupon.findUnique({ where: { code } });
  if (!c || !c.isActive) throw new CouponError("Bu kupon kodu geçerli değil.");
  if (c.startsAt && c.startsAt > now) throw new CouponError("Bu kupon henüz başlamadı.");
  if (c.endsAt && c.endsAt < now) throw new CouponError("Bu kuponun süresi doldu.");
  const min = num(c.minSubtotal);
  if (min != null && subtotal < min) throw new CouponError(`Bu kupon ${formatTry(min)} ve üzeri alışverişlerde geçerli. ${formatTry(round(min - subtotal))} daha ekleyin.`);

  if (c.usageLimit != null) {
    const used = await db.order.count({ where: { couponCode: c.code, status: { notIn: [...NOT_COUNTED] } } });
    if (used >= c.usageLimit) throw new CouponError("Bu kuponun kullanım hakkı doldu.");
  }

  const who: Prisma.OrderWhereInput[] = [];
  if (buyer?.customerId) who.push({ customerId: buyer.customerId });
  if (buyer?.phone) who.push({ customerPhone: buyer.phone });
  if (who.length) {
    if (c.firstOrderOnly) {
      const before = await db.order.count({ where: { OR: who, status: { notIn: [...NOT_COUNTED] } } });
      if (before > 0) throw new CouponError("Bu kupon yalnızca ilk siparişte geçerli.");
    }
    if (c.perCustomerLimit != null) {
      const mine = await db.order.count({ where: { OR: who, couponCode: c.code, status: { notIn: [...NOT_COUNTED] } } });
      if (mine >= c.perCustomerLimit) throw new CouponError(c.perCustomerLimit === 1 ? "Bu kuponu daha önce kullandınız." : "Bu kupon için kullanım hakkınız doldu.");
    }
  }

  const value = num(c.value)!;
  let discount = c.type === "PERCENT" ? (subtotal * value) / 100 : value;
  const max = num(c.maxDiscount);
  if (c.type === "PERCENT" && max != null) discount = Math.min(discount, max);
  discount = round(Math.min(discount, subtotal));
  return { code: c.code, description: c.description, label: couponLabel(c), discount };
}

// ─── Admin ──────────────────────────────────────────────────────────

const optMoney = z
  .union([z.number(), z.string(), z.null()])
  .optional()
  .transform((v) => (v === "" || v == null ? null : Number(v)))
  .refine((v) => v == null || (Number.isFinite(v) && v >= 0), "Tutar 0 veya daha büyük olmalı.");
const optInt = z
  .union([z.number(), z.string(), z.null()])
  .optional()
  .transform((v) => (v === "" || v == null ? null : Number(v)))
  .refine((v) => v == null || (Number.isInteger(v) && v >= 1), "Kullanım sayısı 1 veya daha büyük bir tam sayı olmalı.");
const optDate = z
  .union([z.string(), z.date(), z.null()])
  .optional()
  .transform((v) => (v === "" || v == null ? null : new Date(v)))
  .refine((v) => v == null || !Number.isNaN(v.getTime()), "Geçersiz tarih.");

export const couponInput = z
  .object({
    code: z
      .string()
      .transform(normalizeCode)
      .pipe(z.string().min(3, "Kod en az 3 karakter olmalı (harf ve rakam).").max(30)),
    description: z.string().trim().max(200).default(""),
    type: z.enum(["PERCENT", "FIXED"]),
    value: z.coerce.number().positive("İndirim değeri 0’dan büyük olmalı."),
    minSubtotal: optMoney,
    maxDiscount: optMoney,
    startsAt: optDate,
    endsAt: optDate,
    usageLimit: optInt,
    perCustomerLimit: optInt,
    firstOrderOnly: z.boolean().default(false),
    isActive: z.boolean().default(true),
  })
  .refine((v) => v.type !== "PERCENT" || v.value <= 90, { message: "Yüzde indirim en fazla %90 olabilir.", path: ["value"] })
  .refine((v) => !v.startsAt || !v.endsAt || v.endsAt > v.startsAt, { message: "Bitiş tarihi başlangıçtan sonra olmalı.", path: ["endsAt"] });
export type CouponInput = z.input<typeof couponInput>;

export async function listCoupons() {
  const [rows, usage] = await Promise.all([
    prisma.coupon.findMany({ orderBy: [{ isActive: "desc" }, { createdAt: "desc" }] }),
    prisma.order.groupBy({
      by: ["couponCode"],
      where: { couponCode: { not: null }, status: { notIn: [...NOT_COUNTED] } },
      _count: { _all: true },
      _sum: { discount: true },
    }),
  ]);
  return rows.map((c) => {
    const u = usage.find((x) => x.couponCode === c.code);
    return {
      id: c.id,
      code: c.code,
      description: c.description,
      type: c.type,
      value: num(c.value)!,
      minSubtotal: num(c.minSubtotal),
      maxDiscount: num(c.maxDiscount),
      startsAt: c.startsAt?.toISOString() ?? null,
      endsAt: c.endsAt?.toISOString() ?? null,
      usageLimit: c.usageLimit,
      perCustomerLimit: c.perCustomerLimit,
      firstOrderOnly: c.firstOrderOnly,
      isActive: c.isActive,
      label: couponLabel(c),
      used: u?._count._all ?? 0,
      discountTotal: num(u?._sum.discount) ?? 0,
    };
  });
}
export type CouponRow = Awaited<ReturnType<typeof listCoupons>>[number];

export async function saveCoupon(raw: CouponInput, actor: { name: string; via: "admin" | "mcp" }, idOrCode?: string) {
  const input = couponInput.parse(raw);
  const existing = idOrCode ? await prisma.coupon.findFirst({ where: { OR: [{ id: idOrCode }, { code: normalizeCode(idOrCode) }] } }) : null;
  if (idOrCode && !existing) throw new Error(`Kupon bulunamadı: ${idOrCode}`);
  const clash = await prisma.coupon.findUnique({ where: { code: input.code } });
  if (clash && clash.id !== existing?.id) throw new Error(`${input.code} kodu zaten var.`);
  const saved = existing ? await prisma.coupon.update({ where: { id: existing.id }, data: input }) : await prisma.coupon.create({ data: input });
  await prisma.auditLog.create({
    data: { actor: actor.name, via: actor.via, action: existing ? "update" : "create", entity: "coupon", entityId: saved.id, summary: `${saved.code}: ${couponLabel(saved)}` },
  });
  return saved;
}

export async function deleteCoupon(idOrCode: string, actor: { name: string; via: "admin" | "mcp" }) {
  const c = await prisma.coupon.findFirst({ where: { OR: [{ id: idOrCode }, { code: normalizeCode(idOrCode) }] } });
  if (!c) throw new Error(`Kupon bulunamadı: ${idOrCode}`);
  await prisma.coupon.delete({ where: { id: c.id } });
  await prisma.auditLog.create({ data: { actor: actor.name, via: actor.via, action: "delete", entity: "coupon", entityId: c.id, summary: c.code } });
}
