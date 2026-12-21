// Price per kilogram from a gram option label (client-safe).
import { formatTry } from "./query";

/** "250 g" / "250gr" / "1 kg" / "1,5 kg" → grams; anything else (adet, paket…) → null */
export function gramsOf(label: string): number | null {
  const m = label.toLocaleLowerCase("tr-TR").match(/(\d+(?:[.,]\d+)?)\s*(kg|kilo|kilogram|g|gr|gram)\b/);
  if (!m) return null;
  const n = Number(m[1].replace(",", "."));
  if (!Number.isFinite(n) || n <= 0) return null;
  return m[2].startsWith("k") ? n * 1000 : n;
}

export function pricePerKg(label: string, price: number): number | null {
  const g = gramsOf(label);
  return g ? Math.round((price / g) * 1000 * 100) / 100 : null;
}

/** "₺759,60/kg" or null when the label has no weight */
export function perKgLabel(label: string, price: number): string | null {
  const v = pricePerKg(label, price);
  return v == null ? null : `${formatTry(v)}/kg`;
}
