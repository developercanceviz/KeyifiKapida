// Client-safe order labels and helpers.

export type OrderStatusKey = "PENDING" | "PREPARING" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED" | "RETURNED";
export type PaymentKey = "CASH_ON_DELIVERY" | "CARD_ON_DELIVERY";

export const ORDER_STATUSES: OrderStatusKey[] = ["PENDING", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED", "RETURNED"];
/** Normal delivery flow (cancel / return are side exits). */
export const ORDER_FLOW: OrderStatusKey[] = ["PENDING", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"];
export const OPEN_STATUSES: OrderStatusKey[] = ["PENDING", "PREPARING", "OUT_FOR_DELIVERY"];

/** Admin wording */
export const STATUS_LABEL: Record<OrderStatusKey, string> = {
  PENDING: "Yeni",
  PREPARING: "Hazırlanıyor",
  OUT_FOR_DELIVERY: "Yolda",
  DELIVERED: "Teslim edildi",
  CANCELLED: "İptal",
  RETURNED: "İade",
};

/** Buyer wording */
export const CUSTOMER_STATUS_LABEL: Record<OrderStatusKey, string> = {
  PENDING: "Sipariş alındı",
  PREPARING: "Hazırlanıyor",
  OUT_FOR_DELIVERY: "Yolda",
  DELIVERED: "Teslim edildi",
  CANCELLED: "İptal edildi",
  RETURNED: "İade edildi",
};

export const STATUS_TONE: Record<OrderStatusKey, "neutral" | "ok" | "warn" | "error" | "gold"> = {
  PENDING: "warn",
  PREPARING: "gold",
  OUT_FOR_DELIVERY: "gold",
  DELIVERED: "ok",
  CANCELLED: "error",
  RETURNED: "neutral",
};

export const PAYMENT_LABEL: Record<PaymentKey, string> = {
  CASH_ON_DELIVERY: "Kapıda nakit ödeme",
  CARD_ON_DELIVERY: "Kapıda kartla ödeme",
};
/** Payment wording for the order: at the door, or at the shop for pickup orders. */
export function paymentText(m: PaymentKey, pickup: boolean): string {
  if (!pickup) return PAYMENT_LABEL[m];
  return m === "CASH_ON_DELIVERY" ? "Mağazada nakit ödeme" : "Mağazada kartla ödeme";
}

/** Stored as the order's zone name when the buyer collects the order at the shop. */
export const PICKUP_ZONE_NAME = "Mağazadan teslim";

export const PAYMENT_SHORT: Record<PaymentKey, string> = { CASH_ON_DELIVERY: "Nakit", CARD_ON_DELIVERY: "Kart" };

export const orderNumber = (seq: number) => `KK-${String(seq).padStart(5, "0")}`;

/** "2026-12-22" → "22 Aralık 2026 Salı" */
export function formatDeliveryDay(date: string): string {
  return new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", weekday: "long", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
}

/** "2026-12-22" + "10:00"–"13:00" → "22 Aralık 2026 Salı, 10:00–13:00" */
export function formatDeliveryWindow(date: string, start: string, end: string): string {
  return `${formatDeliveryDay(date)}, ${start}–${end}`;
}

/** Final checkout button. The payment-obligation notice required for distance sales is the line right under it (CheckoutForm). */
export const CONFIRM_BUTTON_TEXT = "Siparişi Onayla";

/** Discount and gift-wrap rows shown between the subtotal and the delivery fee. */
export function orderExtras(o: { couponCode: string | null; discount: number; giftWrapFee: number | null }): { label: string; amount: number }[] {
  return [
    ...(o.couponCode && o.discount > 0 ? [{ label: `İndirim (${o.couponCode})`, amount: -o.discount }] : []),
    ...(o.giftWrapFee != null ? [{ label: "Hediye paketi", amount: o.giftWrapFee }] : []),
  ];
}


/** "-₺50,00" / "Ücretsiz" / "₺30,00" for an extras row (formatter passed in to keep this file dependency-free). */
export const extraAmount = (amount: number, fmt: (n: number) => string) => (amount < 0 ? `-${fmt(-amount)}` : amount === 0 ? "Ücretsiz" : fmt(amount));
