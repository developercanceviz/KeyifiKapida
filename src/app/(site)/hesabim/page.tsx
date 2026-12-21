import Link from "next/link";
import { ChevronRight, Package } from "lucide-react";
import { StatePanel } from "@/components/ui/StatePanel";
import { StatusBadge } from "@/components/account/StatusBadge";
import { FormNotice } from "@/components/account/form";
import { ReorderButton } from "@/components/account/OrderExtras";
import { requireCustomer } from "@/lib/customer/auth";
import { listCustomerOrders } from "@/lib/orders/service";
import { formatTry } from "@/lib/catalog/query";

const fmt = (iso: string) => new Date(iso).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" });

export default async function MyOrdersPage({ searchParams }: { searchParams: { sifre?: string } }) {
  const c = await requireCustomer();
  const orders = await listCustomerOrders(c.id);
  return (
    <section aria-labelledby="orders-title">
      <h2 id="orders-title" className="font-display text-[28px] text-forest-900">
        Siparişlerim
      </h2>
      {searchParams.sifre === "yenilendi" && (
        <div className="mt-4">
          <FormNotice>Şifreniz yenilendi.</FormNotice>
        </div>
      )}
      {orders.length === 0 ? (
        <StatePanel icon={Package} title="Henüz siparişiniz yok" text="Ürünlerimizi inceleyip sepetinize ekleyerek ilk siparişinizi verebilirsiniz.">
          <Link href="/urunler" className="btn-primary">
            Ürünleri Keşfet
          </Link>
        </StatePanel>
      ) : (
        <ul className="mt-5 space-y-3">
          {orders.map((o) => (
            <li key={o.id} className="relative">
              <Link href={`/hesabim/siparisler/${o.seq}`} className="flex items-center gap-4 rounded-card border border-line bg-white p-4 transition-shadow hover:shadow-card sm:p-5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-bold text-forest-900">{o.number}</span>
                    <StatusBadge status={o.status} />
                  </div>
                  <p className="mt-1 text-sm text-ink-600">
                    {fmt(o.createdAt)} · {o.items.reduce((n, i) => n + i.qty, 0)} ürün
                  </p>
                  <p className="mt-1 truncate text-sm text-ink-900">{o.items.map((i) => i.name).join(", ")}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-bold text-forest-900">{o.total === 0 && o.hasUnpricedItems ? "Teyit edilecek" : formatTry(o.total)}</p>
                  {o.hasUnpricedItems && o.total > 0 && <p className="text-xs text-ink-600">+ teyit edilecek</p>}
                </div>
                <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-gold-600" />
              </Link>
              <ReorderButton items={o.items} className="mt-2 bg-white" />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
