// Client-safe delivery types and helpers (zones, slots, Istanbul dates).

export interface ZoneArea {
  district: string;
  /** Empty = the whole district */
  neighbourhoods: string[];
}

export interface PublicZone {
  id: string;
  name: string;
  fee: number;
  minOrderAmount: number | null;
  freeDeliveryThreshold: number | null;
  areas: ZoneArea[];
}

export interface SlotOption {
  /** "2026-12-22|10:00" */
  key: string;
  date: string;
  start: string;
  end: string;
  /** null = unlimited */
  remaining: number | null;
  full: boolean;
}

export interface DayOption {
  date: string;
  label: string;
  slots: SlotOption[];
}

export const DELIVERY_CITY = "Konya";
export const WEEKDAYS = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
export const WEEKDAYS_SHORT = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];

/** Turkish-aware normalisation for matching "Karatay" / "KARATAY " / "karatay". */
export const norm = (s: string) =>
  s
    .toLocaleLowerCase("tr-TR")
    .replace(/\s+(mah(allesi|\.)?|mh\.?)$/, "")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Finds the zone for a district + neighbourhood. A zone that lists the
 * neighbourhood wins over one that covers the whole district.
 */
export function matchZone<Z extends { areas: ZoneArea[] }>(zones: Z[], district: string, neighbourhood: string): Z | null {
  const d = norm(district);
  const n = norm(neighbourhood);
  if (!d) return null;
  let whole: Z | null = null;
  for (const z of zones) {
    for (const a of z.areas) {
      if (norm(a.district) !== d) continue;
      if (a.neighbourhoods.length === 0) whole ??= z;
      else if (n && a.neighbourhoods.some((x) => norm(x) === n)) return z;
    }
  }
  return whole;
}

/** Districts that have at least one zone, with their neighbourhood list (empty = any neighbourhood). */
export function deliveryDistricts(zones: { areas: ZoneArea[] }[]): { district: string; neighbourhoods: string[]; whole: boolean }[] {
  const map = new Map<string, { district: string; neighbourhoods: Set<string>; whole: boolean }>();
  for (const z of zones)
    for (const a of z.areas) {
      const k = norm(a.district);
      const e = map.get(k) ?? { district: a.district.trim(), neighbourhoods: new Set<string>(), whole: false };
      if (a.neighbourhoods.length === 0) e.whole = true;
      a.neighbourhoods.forEach((n) => e.neighbourhoods.add(n.trim()));
      map.set(k, e);
    }
  return Array.from(map.values())
    .map((e) => ({ district: e.district, whole: e.whole, neighbourhoods: Array.from(e.neighbourhoods).sort((a, b) => a.localeCompare(b, "tr")) }))
    .sort((a, b) => a.district.localeCompare(b.district, "tr"));
}

/** Delivery fee after the zone's free-delivery threshold. */
export function zoneFee(zone: Pick<PublicZone, "fee" | "freeDeliveryThreshold">, subtotal: number): number {
  return zone.freeDeliveryThreshold != null && subtotal >= zone.freeDeliveryThreshold ? 0 : zone.fee;
}

// ─── Istanbul time (UTC+3 all year since 2016) ────────────────────────

const TR_OFFSET_MS = 3 * 3600_000;

/** "YYYY-MM-DD" of the given instant in Istanbul. */
export function istanbulDate(at: Date = new Date()): string {
  return new Date(at.getTime() + TR_OFFSET_MS).toISOString().slice(0, 10);
}

/** Instant of a local Istanbul date + "HH:MM". */
export function istanbulInstant(date: string, time: string): Date {
  return new Date(`${date}T${time}:00+03:00`);
}

export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const weekdayOf = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();

export function dayLabel(date: string, today: string): string {
  const base = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", weekday: "long", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
  if (date === today) return `Bugün · ${base}`;
  if (date === addDays(today, 1)) return `Yarın · ${base}`;
  return base;
}

export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
