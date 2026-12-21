import Link from "next/link";
import { ChevronRight, Search, ShoppingBag } from "lucide-react";
import { listOrders, orderCounts } from "@/lib/orders/service";
import { ORDER_STATUSES, PAYMENT_LABEL, STATUS_LABEL } from "@/lib/orders/labels";
import { formatTry } from "@/lib/catalog/query";
import { Badge, PageTitle } from "@/components/admin/ui";
import { STATUS_TONE } from "@/lib/orders/labels";

export const metadata = { title: "Siparişler" };

const fmt = (iso: string) => new Date(iso).toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Istanbul" });

export default async function OrdersPage({ searchParams }: { searchParams: { durum?: string; q?: string } }) {
  const status = searchParams.durum ?? "open";
  const [orders, counts] = await Promise.all([listOrders({ status: status === "all" ? undefined : status, q: searchParams.q }), orderCounts()]);
  const open = counts.PENDING + counts.CONFIRMED + counts.PREPARING + counts.OUT_FOR_DELIVERY;
  const tabs = [
    { id: "open", label: "Açık", n: open },
    ...ORDER_STATUSES.map((s) => ({ id: s, label: STATUS_LABEL[s], n: counts[s] })),
    { id: "all", label: "Tümü", n: Object.values(counts).reduce((a, b) => a + b, 0) },
  ];
  const href = (d: string) => `/admin/siparisler?durum=${d}${searchParams.q ? `&q=${encodeURIComponent(searchParams.q)}` : ""}`;

  return (
    <>
      <PageTitle title="Siparişler" description="Web sitesinden gelen siparişler. Ödeme kapıda (nakit veya kart) alınır; online ödeme yoktur." />

      <form className="mb-4 flex gap-2" role="search">
        <input type="hidden" name="durum" value={status} />
        <label htmlFor="order-q" className="sr-only">
          Sipariş ara
        </label>
        <div className="relative flex-1">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-600" />
          <input id="order-q" name="q" defaultValue={searchParams.q} placeholder="Sipariş no, ad, e-posta veya telefon" className="w-full rounded-lg border border-line bg-white py-2.5 pl-9 pr-3 text-[15px] focus:border-forest-800 focus:outline-none focus:ring-2 focus:ring-forest-800/20" />
        </div>
        <button type="submit" className="inline-flex min-h-[40px] items-center rounded-lg bg-forest-900 px-4 text-sm font-semibold text-cream-50">
          Ara
        </button>
      </form>

      <nav aria-label="Durum filtresi" className="mb-4 flex gap-1 overflow-x-auto rounded-lg border border-line bg-white p-1">
        {tabs.map((t) => (
          <Link
            key={t.id}
            href={href(t.id)}
            aria-current={status === t.id ? "page" : undefined}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-sm font-semibold ${status === t.id ? "bg-forest-900 text-cream-50" : "text-ink-600 hover:bg-cream-100"}`}
          >
            {t.label}
            <span className={`rounded-full px-1.5 text-xs ${status === t.id ? "bg-cream-50/20" : "bg-cream-100"}`}>{t.n}</span>
          </Link>
        ))}
      </nav>

      {orders.length === 0 ? (
        <div className="rounded-panel border border-line bg-white p-10 text-center text-ink-600">
          <ShoppingBag aria-hidden="true" className="mx-auto mb-3 h-8 w-8 text-gold-600" />
          Bu filtrede sipariş yok.
        </div>
      ) : (
        <ul className="divide-y divide-line rounded-panel border border-line bg-white">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/admin/siparisler/${o.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-cream-100/50 md:gap-5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-forest-900">{o.number}</span>
                    <Badge tone={STATUS_TONE[o.status]}>{STATUS_LABEL[o.status]}</Badge>
                    {o.hasUnpricedItems && <Badge tone="warn">Fiyat teyidi</Badge>}
                  </div>
                  <p className="mt-0.5 truncate text-sm text-ink-900">
                    {o.customerName} · {o.customerPhoneDisplay} · {o.address.district}
                  </p>
                  <p className="truncate text-xs text-ink-600">
                    {fmt(o.createdAt)} · {o.items.reduce((n, i) => n + i.qty, 0)} ürün · {PAYMENT_LABEL[o.paymentMethod]}
                  </p>
                </div>
                <span className="shrink-0 text-right font-bold text-forest-900">{o.total === 0 && o.hasUnpricedItems ? "Teyit edilecek" : formatTry(o.total)}</span>
                <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-ink-600" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
