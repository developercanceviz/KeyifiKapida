import { CUSTOMER_STATUS_LABEL, type OrderStatusKey } from "@/lib/orders/labels";
import { cn } from "@/lib/utils";

const TONES: Record<OrderStatusKey, string> = {
  PENDING: "bg-gold-200/70 text-forest-900",
  PREPARING: "bg-forest-900/10 text-forest-900",
  OUT_FOR_DELIVERY: "bg-gold-400/25 text-forest-900",
  DELIVERED: "bg-success/10 text-success",
  CANCELLED: "bg-error/10 text-error",
  RETURNED: "bg-ink-600/10 text-ink-900",
};

export function StatusBadge({ status, className }: { status: OrderStatusKey; className?: string }) {
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold", TONES[status], className)}>{CUSTOMER_STATUS_LABEL[status]}</span>;
}
