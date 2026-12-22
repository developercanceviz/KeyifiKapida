/**
 * Delivery zones (Konya areas with their own fee) and bookable time slots.
 * Used by checkout (buyer), the admin "Teslimat" page and the courier list.
 */
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { TIME_RE, addDays, dayLabel, istanbulDate, istanbulInstant, weekdayOf, type DayOption, type PublicZone, type ZoneArea } from "./shared";

const dec = (v: { toString(): string } | null | undefined) => (v == null ? null : Number(v.toString()));
const areasOf = (v: unknown): ZoneArea[] =>
  (Array.isArray(v) ? v : [])
    .filter((a): a is ZoneArea => !!a && typeof a.district === "string")
    .map((a) => ({ district: a.district, neighbourhoods: Array.isArray(a.neighbourhoods) ? a.neighbourhoods.filter((n: unknown) => typeof n === "string") : [] }));

/** Statuses that do not use up slot capacity. */
const NOT_COUNTED = ["CANCELLED", "RETURNED"] as const;

// ─── Zones ──────────────────────────────────────────────────────────

export async function listZones(activeOnly = true): Promise<(PublicZone & { isActive: boolean; sortOrder: number })[]> {
  const rows = await prisma.deliveryZone.findMany({ where: activeOnly ? { isActive: true } : {}, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });
  return rows.map((z) => ({
    id: z.id,
    name: z.name,
    fee: dec(z.fee)!,
    minOrderAmount: dec(z.minOrderAmount),
    freeDeliveryThreshold: dec(z.freeDeliveryThreshold),
    areas: areasOf(z.areas),
    isActive: z.isActive,
    sortOrder: z.sortOrder,
  }));
}

const moneyReq = z.number().min(0, "Tutar negatif olamaz.").max(100000);
const moneyOpt = moneyReq.nullable().optional().transform((v) => v ?? null);

export const zoneInput = z.object({
  name: z.string().trim().min(2, "Bölge adı girin.").max(60),
  fee: moneyReq,
  minOrderAmount: moneyOpt,
  freeDeliveryThreshold: moneyOpt,
  areas: z
    .array(
      z.object({
        district: z.string().trim().min(2, "İlçe adı girin.").max(60),
        neighbourhoods: z.array(z.string().trim().min(2).max(80)).min(1, "Her ilçe için teslimat yapılan mahalleleri yazın (ör. Karatay: Akabe, Fetih).").max(300),
      }),
    )
    .min(1, "En az bir ilçe girin.")
    .max(40),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(9999).default(0),
});
export type ZoneInput = z.input<typeof zoneInput>;

export async function saveZone(raw: ZoneInput, id?: string) {
  const input = zoneInput.parse(raw);
  const data = { ...input, areas: input.areas as unknown as Prisma.InputJsonValue };
  return id ? prisma.deliveryZone.update({ where: { id }, data }) : prisma.deliveryZone.create({ data });
}

export const deleteZone = (id: string) => prisma.deliveryZone.delete({ where: { id } });

// ─── Slots ──────────────────────────────────────────────────────────

export async function listSlots(activeOnly = true) {
  const rows = await prisma.deliverySlot.findMany({ where: activeOnly ? { isActive: true } : {}, orderBy: [{ startTime: "asc" }, { sortOrder: "asc" }] });
  return rows.map((s) => ({ id: s.id, startTime: s.startTime, endTime: s.endTime, capacity: s.capacity, weekdays: s.weekdays, isActive: s.isActive, sortOrder: s.sortOrder }));
}

export const slotInput = z
  .object({
    startTime: z.string().regex(TIME_RE, "Saat SS:DD biçiminde olmalı."),
    endTime: z.string().regex(TIME_RE, "Saat SS:DD biçiminde olmalı."),
    capacity: z.number().int().min(1, "Sınır en az 1 olmalı.").max(1000).nullable().optional().transform((v) => v ?? null),
    weekdays: z.array(z.number().int().min(0).max(6)).min(1, "En az bir gün seçin.").max(7),
    isActive: z.boolean().default(true),
  })
  .refine((v) => v.endTime > v.startTime, { message: "Bitiş saati başlangıçtan sonra olmalı.", path: ["endTime"] });
export type SlotInput = z.input<typeof slotInput>;

export async function saveSlot(raw: SlotInput, id?: string) {
  const input = slotInput.parse(raw);
  const data = { ...input, weekdays: Array.from(new Set(input.weekdays)).sort() };
  return id ? prisma.deliverySlot.update({ where: { id }, data }) : prisma.deliverySlot.create({ data });
}

export const deleteSlot = (id: string) => prisma.deliverySlot.delete({ where: { id } });

export const scheduleInput = z.object({
  slotCutoffMinutes: z.number().int().min(0).max(7 * 24 * 60),
  bookingDaysAhead: z.number().int().min(0).max(30),
  closedDates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).max(200),
});

export async function getSchedule() {
  const s = await prisma.storeSettings.findUnique({ where: { id: 1 }, select: { slotCutoffMinutes: true, bookingDaysAhead: true, closedDates: true } });
  return {
    slotCutoffMinutes: s?.slotCutoffMinutes ?? 60,
    bookingDaysAhead: s?.bookingDaysAhead ?? 3,
    closedDates: (Array.isArray(s?.closedDates) ? (s!.closedDates as unknown[]) : []).filter((d): d is string => typeof d === "string").sort(),
  };
}

export async function saveSchedule(raw: z.input<typeof scheduleInput>) {
  const input = scheduleInput.parse(raw);
  await prisma.storeSettings.upsert({ where: { id: 1 }, update: input, create: { id: 1, ...input } });
}

/**
 * Bookable days and slots from now: today … today + bookingDaysAhead, skipping
 * closed dates and weekdays without slots. A slot closes cutoff minutes before
 * its start, or when its order limit is reached.
 */
export async function availableDays(now: Date = new Date()): Promise<DayOption[]> {
  const [slots, sched] = await Promise.all([listSlots(true), getSchedule()]);
  if (!slots.length) return [];
  const today = istanbulDate(now);
  const dates = Array.from({ length: sched.bookingDaysAhead + 1 }, (_, i) => addDays(today, i)).filter((d) => !sched.closedDates.includes(d));
  const booked = await prisma.order.groupBy({
    by: ["deliveryDate", "slotStart"],
    where: { deliveryDate: { gte: new Date(`${today}T00:00:00Z`), lte: new Date(`${addDays(today, sched.bookingDaysAhead)}T00:00:00Z`) }, status: { notIn: [...NOT_COUNTED] }, fulfillment: "DELIVERY" },
    _count: { _all: true },
  });
  const used = (date: string, start: string) => booked.find((b) => b.deliveryDate.toISOString().slice(0, 10) === date && b.slotStart === start)?._count._all ?? 0;

  const days: DayOption[] = [];
  for (const date of dates) {
    const wd = weekdayOf(date);
    const list = slots
      .filter((s) => s.weekdays.includes(wd))
      .filter((s) => istanbulInstant(date, s.startTime).getTime() - sched.slotCutoffMinutes * 60_000 > now.getTime())
      .map((s) => {
        const remaining = s.capacity == null ? null : Math.max(0, s.capacity - used(date, s.startTime));
        return { key: `${date}|${s.startTime}`, date, start: s.startTime, end: s.endTime, remaining, full: remaining === 0 };
      });
    if (list.length) days.push({ date, label: dayLabel(date, today), slots: list });
  }
  return days;
}

export class SlotError extends Error {}

/**
 * Re-checks a chosen slot inside the order transaction. An advisory lock per
 * date+slot serialises concurrent checkouts so the order limit is never exceeded.
 */
/** Pickup orders use the same time windows but do not take courier capacity. */
export async function reserveSlot(tx: Prisma.TransactionClient, key: string, now: Date = new Date(), opts: { pickup?: boolean } = {}) {
  const [date, start] = key.split("|");
  if (!date || !start || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !TIME_RE.test(start)) throw new SlotError("Teslimat zamanı seçin.");
  const sched = await getSchedule();
  const today = istanbulDate(now);
  if (date < today || date > addDays(today, sched.bookingDaysAhead) || sched.closedDates.includes(date)) throw new SlotError("Seçilen teslimat günü artık uygun değil. Lütfen başka bir zaman seçin.");
  const slot = await tx.deliverySlot.findFirst({ where: { isActive: true, startTime: start, weekdays: { has: weekdayOf(date) } } });
  if (!slot) throw new SlotError("Seçilen teslimat saati artık uygun değil. Lütfen başka bir zaman seçin.");
  if (istanbulInstant(date, start).getTime() - sched.slotCutoffMinutes * 60_000 <= now.getTime())
    throw new SlotError("Seçilen teslimat saati için sipariş süresi doldu. Lütfen başka bir zaman seçin.");
  if (slot.capacity != null && !opts.pickup) {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`slot:${date}|${start}`}))`;
    const used = await tx.order.count({ where: { deliveryDate: new Date(`${date}T00:00:00Z`), slotStart: start, status: { notIn: [...NOT_COUNTED] }, fulfillment: "DELIVERY" } });
    if (used >= slot.capacity) throw new SlotError("Seçilen teslimat saati doldu. Lütfen başka bir zaman seçin.");
  }
  return { date, deliveryDate: new Date(`${date}T00:00:00Z`), slotStart: slot.startTime, slotEnd: slot.endTime };
}
