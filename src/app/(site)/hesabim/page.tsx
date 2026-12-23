import Image from "next/image";
import Link from "next/link";
import { Clock, Package } from "lucide-react";
import { StatePanel } from "@/components/ui/StatePanel";
import { StatusBadge } from "@/components/account/StatusBadge";
import { FormNotice } from "@/components/account/form";
import { ReorderButton } from "@/components/account/OrderExtras";
import { requireCustomer } from "@/lib/customer/auth";
import { listCustomerOrders } from "@/lib/orders/service";
import { OPEN_STATUSES } from "@/lib/orders/labels";
import { formatTry } from "@/lib/catalog/query";
import { cn } from "@/lib/utils";

/** Siparişlerim (Stitch): "Devam Eden" / "Geçmiş" tabs, one card per order. */
export default async function MyOrdersPage({ searchParams }: { searchParams: { sifre?: string; liste?: string } }) {
  const c = await requireCustomer();
  const orders = await listCustomerOrders(c.id);
  const open = orders.filter((o) => OPEN_STATUSES.includes(o.status));
  const past = orders.filter((o) => !OPEN_STATUSES.includes(o.status));
  const tab = searchParams.liste === "gecmis" || (searchParams.liste !== "devam" && open.length === 0) ? "gecmis" : "devam";
  const list = tab === "devam" ? open : past;
  const tabCls = (on: boolean) => cn("flex min-h-[46px] flex-1 items-center justify-center gap-1.5 border-b-[3px] text-[15px] font-bold", on ? "border-gold-400 text-forest-950" : "border-transparent text-ink-600 hover:text-ink-900");

  return (
    <section aria-labelledby="orders-title" className="scroll-mt-28">
      <h2 id="orders-title" className="font-display text-[24px] font-extrabold text-ink-900 sm:text-[28px]">
        Siparişlerim
      </h2>
      {searchParams.sifre === "yenilendi" && (
        <div className="mt-4">
          <FormNotice>Şifreniz yenilendi.</FormNotice>
        </div>
      )}
      {orders.length === 0 ? (
        <StatePanel icon={Package} title="Henüz siparişiniz yok" text="Ürünlerimizi inceleyip sepetinize ekleyerek ilk siparişinizi verebilirsiniz.">
          <Link href="/urunler" className="btn-gold">
            Ürünleri keşfet
          </Link>
        </StatePanel>
      ) : (
        <>
          <nav aria-label="Sipariş listesi" className="mt-3 flex border-b border-line">
            <Link href="/hesabim?liste=devam" aria-current={tab === "devam" ? "page" : undefined} className={tabCls(tab === "devam")} scroll={false}>
              Devam Eden <span className="text-sm font-semibold text-ink-600">({open.length})</span>
            </Link>
            <Link href="/hesabim?liste=gecmis" aria-current={tab === "gecmis" ? "page" : undefined} className={tabCls(tab === "gecmis")} scroll={false}>
              Geçmiş <span className="text-sm font-semibold text-ink-600">({past.length})</span>
            </Link>
          </nav>
          {list.length === 0 ? (
            <p className="mt-4 rounded-xl border border-line bg-white p-4 text-[15px] text-ink-600">{tab === "devam" ? "Şu anda devam eden siparişiniz yok." : "Geçmiş siparişiniz yok."}</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {list.map((o) => {
                const count = o.items.reduce((n, i) => n + i.qty, 0);
                const thumbs = o.items.filter((i) => i.image).slice(0, 3);
                return (
                  <li key={o.id} className="rounded-xl border border-line bg-white p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-display text-[17px] font-bold text-ink-900">Sipariş {o.number}</p>
                      <StatusBadge status={o.status} />
                    </div>
                    <div className="mt-3 flex items-center gap-3">
                      <div className="flex shrink-0 gap-1.5">
                        {thumbs.map((i) => (
                          <span key={i.id} className="relative h-12 w-12 overflow-hidden rounded-lg bg-cream-100">
                            <Image src={i.image!} alt="" fill sizes="48px" className="object-cover" />
                          </span>
                        ))}
                        {o.items.length > thumbs.length && thumbs.length > 0 && <span className="grid h-12 w-12 place-items-center rounded-lg bg-cream-100 text-sm font-bold text-ink-600">+{o.items.length - thumbs.length}</span>}
                      </div>
                      <p className="min-w-0 flex-1 text-right text-[15px] font-bold text-ink-900">
                        {count} ürün · {o.total === 0 && o.hasUnpricedItems ? "Teyit edilecek" : formatTry(o.total)}
                      </p>
                    </div>
                    <p className="mt-3 flex items-start gap-2 text-sm text-ink-600">
                      <Clock aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>
                        {o.pickup ? "Teslim alma" : "Teslimat"}: <strong className="font-semibold text-ink-900">{o.delivery.label}</strong>
                      </span>
                    </p>
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                      <Link href={`/hesabim/siparisler/${o.seq}`} className="btn-gold flex-1">
                        Siparişi görüntüle<span className="sr-only"> ({o.number})</span>
                      </Link>
                      {tab === "gecmis" && <ReorderButton items={o.items} className="flex-1" />}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
