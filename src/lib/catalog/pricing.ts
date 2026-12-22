// Sale prices: one rule shared by the shop pages and the server-side cart total,
// so the price on a card is the price charged. Client-safe (no Prisma imports).

export interface SaleInput {
  priceTry: number | null;
  salePriceTry: number | null;
  saleStartsAt: Date | string | null;
  saleEndsAt: Date | string | null;
}

export interface EffectivePrice {
  /** Price charged right now */
  price: number | null;
  /** Regular price, only while a sale is running (for the strikethrough) */
  regular?: number;
  startsAt?: string;
  endsAt?: string;
}

const time = (d: Date | string | null) => (d == null ? null : new Date(d).getTime());

export function saleActive(v: SaleInput, now = Date.now()): boolean {
  if (v.priceTry == null || v.salePriceTry == null || !(v.salePriceTry < v.priceTry)) return false;
  const s = time(v.saleStartsAt);
  const e = time(v.saleEndsAt);
  return (s == null || s <= now) && (e == null || now < e);
}

export function effectivePrice(v: SaleInput, now = Date.now()): EffectivePrice {
  if (!saleActive(v, now)) return { price: v.priceTry };
  return {
    price: v.salePriceTry,
    regular: v.priceTry ?? undefined,
    startsAt: v.saleStartsAt ? new Date(v.saleStartsAt).toISOString() : undefined,
    endsAt: v.saleEndsAt ? new Date(v.saleEndsAt).toISOString() : undefined,
  };
}

export const discountPercent = (price: number, regular: number) => Math.round((1 - price / regular) * 100);

const TZ = "Europe/Istanbul";
const dayMonth = (iso: string) => {
  const parts = new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, day: "numeric", month: "long" }).formatToParts(new Date(iso));
  return { day: parts.find((p) => p.type === "day")!.value, month: parts.find((p) => p.type === "month")!.value };
};

/** "29–31 Aralık", "29 Aralık – 2 Ocak" or "31 Aralık’a kadar" (Konya time). */
export function saleDateLabel(startsAt?: string, endsAt?: string): string | null {
  if (!endsAt) return null;
  // End is stored as the first moment after the last sale day.
  const last = new Date(new Date(endsAt).getTime() - 1).toISOString();
  const e = dayMonth(last);
  if (!startsAt) return `${e.day} ${e.month}’a kadar`;
  const s = dayMonth(startsAt);
  if (s.month === e.month) return s.day === e.day ? `${e.day} ${e.month}` : `${s.day}–${e.day} ${e.month}`;
  return `${s.day} ${s.month} – ${e.day} ${e.month}`;
}

/** yyyy-mm-dd (Konya day) ↔ stored instants: start = 00:00, end = next day 00:00 (exclusive). */
export const dayInputFromIso = (iso: string | null | undefined, isEnd = false): string => {
  if (!iso) return "";
  const d = new Date(new Date(iso).getTime() - (isEnd ? 1 : 0));
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
};
export const isoFromDayInput = (day: string, isEnd = false): string | null => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const start = new Date(`${day}T00:00:00+03:00`).getTime();
  return new Date(isEnd ? start + 86_400_000 : start).toISOString();
};
