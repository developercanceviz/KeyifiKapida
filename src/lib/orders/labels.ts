// Client-safe order labels and helpers.

export type OrderStatusKey = "PENDING" | "CONFIRMED" | "PREPARING" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED";
export type PaymentKey = "CASH_ON_DELIVERY" | "CARD_ON_DELIVERY";

export const ORDER_STATUSES: OrderStatusKey[] = ["PENDING", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"];

export const STATUS_LABEL: Record<OrderStatusKey, string> = {
  PENDING: "Onay bekliyor",
  CONFIRMED: "Onaylandı",
  PREPARING: "Hazırlanıyor",
  OUT_FOR_DELIVERY: "Yolda",
  DELIVERED: "Teslim edildi",
  CANCELLED: "İptal edildi",
};

/** Badge tone per status (admin + account pages). */
export const STATUS_TONE: Record<OrderStatusKey, "neutral" | "ok" | "warn" | "error" | "gold"> = {
  PENDING: "warn",
  CONFIRMED: "gold",
  PREPARING: "gold",
  OUT_FOR_DELIVERY: "gold",
  DELIVERED: "ok",
  CANCELLED: "error",
};

export const PAYMENT_LABEL: Record<PaymentKey, string> = {
  CASH_ON_DELIVERY: "Kapıda nakit ödeme",
  CARD_ON_DELIVERY: "Kapıda kartla ödeme",
};

export const orderNumber = (seq: number) => `KK-${String(seq).padStart(5, "0")}`;

/** Accepts "KK-00012", "kk12" or "12". */
export function parseOrderNumber(v: string): number | null {
  const m = v.trim().match(/^(?:kk-?)?0*(\d{1,9})$/i);
  return m ? Number(m[1]) : null;
}
