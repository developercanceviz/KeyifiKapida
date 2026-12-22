"use client";

import Image from "next/image";
import Link from "next/link";
import { AlertTriangle, MapPin, Minus, Plus, ShoppingBag, Trash2, Truck } from "lucide-react";
import { useDelivery } from "@/components/shop/DeliveryProvider";
import { formatTry } from "@/lib/catalog/query";
import type { Quote } from "@/lib/orders/service";
import { useSite } from "@/components/layout/SiteProvider";
import { StatePanel } from "@/components/ui/StatePanel";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { GENERIC_MESSAGE, whatsappUrl } from "@/lib/whatsapp";
import { useCart } from "./CartProvider";
import { useQuote } from "./useQuote";
import { perKgLabel } from "@/lib/catalog/unit-price";

export function CartView() {
  const site = useSite();
  const cart = useCart();
  const delivery = useDelivery();
  const a = delivery.address;
  // Price the delivery for the chosen neighbourhood (not the range of all zones).
  const { quote, error, loading } = useQuote(a ? { district: a.district, neighbourhood: a.neighbourhood } : null);

  if (!site.orders.enabled) {
    return (
      <StatePanel icon={ShoppingBag} title="Online sipariş şu anda kapalı" text="Siparişleriniz için WhatsApp üzerinden bize yazabilirsiniz.">
        <a href={whatsappUrl(site.whatsappNumber, GENERIC_MESSAGE)} target="_blank" rel="noopener noreferrer" className="btn-primary">
          <WhatsAppIcon className="h-6 w-6" /> WhatsApp’tan Yaz
        </a>
      </StatePanel>
    );
  }

  if (cart.ready && cart.items.length === 0) {
    return (
      <StatePanel icon={ShoppingBag} title="Sepetiniz boş" text="Ürünlerimize göz atın; beğendiğiniz ürünü gramajını seçerek sepetinize ekleyin.">
        <Link href="/urunler" className="btn-primary">
          Ürünleri Keşfet
        </Link>
      </StatePanel>
    );
  }

  const blocked = !quote || quote.lines.some((l) => !l.orderable) || quote.minOrderShortfall != null;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
      <section aria-label="Sepetteki ürünler">
        <ul className="divide-y divide-line rounded-card border border-line bg-white">
          {cart.items.map((item) => {
            const line = quote?.lines.find((l) => l.slug === item.slug && l.variant === item.variant);
            const image = line?.image ?? item.image;
            return (
              <li key={`${item.slug}|${item.variant}`} className="flex gap-4 p-4 sm:p-5">
                <Link href={`/urun/${item.slug}`} className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-cream-100 sm:h-24 sm:w-24">
                  {image && <Image src={image.src} alt="" fill sizes="96px" className="object-cover" />}
                </Link>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link href={`/urun/${item.slug}`} className="font-semibold text-forest-900 hover:underline">
                        {line?.name ?? item.name}
                      </Link>
                      <p className="text-sm text-ink-600">
                        {item.variant}
                        {line?.unitPrice != null && perKgLabel(item.variant, line.unitPrice) && <span className="ml-1.5 text-xs">({perKgLabel(item.variant, line.unitPrice)})</span>}
                      </p>
                    </div>
                    <p className="shrink-0 text-right font-semibold text-forest-900">
                      {loading && !line ? "…" : line?.lineTotal != null ? formatTry(line.lineTotal) : null}
                    </p>
                  </div>
                  {line && !line.orderable && (
                    <p role="alert" className="flex items-start gap-1.5 text-sm font-medium text-error">
                      <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                      {line.problem} Lütfen sepetten çıkarın.
                    </p>
                  )}
                  <div className="mt-auto flex items-center justify-between gap-3">
                    <div className="flex h-10 items-center rounded-lg border border-line" role="group" aria-label={`${item.name} adedi`}>
                      <button type="button" onClick={() => cart.setQty(item.slug, item.variant, item.qty - 1)} disabled={item.qty <= 1} aria-label="Adedi azalt" className="flex h-full w-10 items-center justify-center disabled:opacity-40">
                        <Minus aria-hidden="true" className="h-4 w-4" />
                      </button>
                      <span className="w-8 text-center font-semibold tabular-nums">{item.qty}</span>
                      <button type="button" onClick={() => cart.setQty(item.slug, item.variant, item.qty + 1)} disabled={item.qty >= 99} aria-label="Adedi artır" className="flex h-full w-10 items-center justify-center disabled:opacity-40">
                        <Plus aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </div>
                    {line?.unitPrice != null && item.qty > 1 && <span className="hidden text-sm text-ink-600 sm:inline">Birim: {formatTry(line.unitPrice)}</span>}
                    <button type="button" onClick={() => cart.remove(item.slug, item.variant)} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-2 text-sm font-semibold text-error hover:bg-error/5">
                      <Trash2 aria-hidden="true" className="h-4 w-4" /> Kaldır
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <Link href="/urunler" className="mt-4 inline-flex min-h-[44px] items-center font-semibold text-forest-900 underline underline-offset-4">
          Alışverişe devam et
        </Link>
      </section>

      <aside aria-label="Sipariş özeti" className="h-fit rounded-card border border-line bg-white p-5 lg:sticky lg:top-28">
        <h2 className="font-display text-2xl text-forest-900">Sipariş Özeti</h2>
        {error && <p className="mt-3 text-sm text-error">{error}</p>}
        <button type="button" onClick={() => delivery.openPicker()} className="mt-3 flex w-full items-center gap-2.5 rounded-lg border border-line px-3 py-2.5 text-left hover:border-forest-800">
          <MapPin aria-hidden="true" className="h-5 w-5 shrink-0 text-forest-800" />
          <span className="min-w-0 flex-1">
            <b className="block text-sm text-forest-900">{a ? `${a.title} · ${a.neighbourhood} Mah.` : "Teslimat adresi seçin"}</b>
            <small className="block text-xs text-ink-600">{a ? `${a.district}` : "Teslimat ücretini görmek için"}</small>
          </span>
          <small className="text-xs font-semibold text-forest-900">{a ? "Değiştir" : "Seç"}</small>
        </button>
        <OrderTotals quote={quote} loading={loading} />
        {quote?.outOfArea && a && (
          <p role="alert" className="mt-4 rounded-lg bg-error/5 px-3 py-2.5 text-sm font-medium text-error">
            {a.neighbourhood} Mah. için henüz teslimat yapmıyoruz. Listeden teslimat yaptığımız bir mahalle seçin.
          </p>
        )}
        {quote?.minOrderShortfall != null && (
          <p role="alert" className="mt-4 rounded-lg bg-gold-200/50 px-3 py-2.5 text-sm text-forest-900">
            En az sipariş tutarı {formatTry(quote.minOrderAmount!)}. Sepetinize {formatTry(quote.minOrderShortfall)} tutarında daha ürün ekleyin.
          </p>
        )}
        <Link
          href="/siparis"
          aria-disabled={blocked}
          onClick={(e) => blocked && e.preventDefault()}
          className={`btn-gold mt-5 w-full min-h-[50px] text-[16px] font-bold ${blocked ? "pointer-events-none opacity-50" : ""}`}
        >
          Siparişi Tamamla
        </Link>
        <p className="mt-3 text-center text-xs text-ink-600">
          Ödeme {site.orders.pickup.enabled ? "teslimatta ya da mağazadan teslim alırken" : "teslimatta"}: {[site.orders.cash && "nakit", site.orders.card && "kredi/banka kartı"].filter(Boolean).join(" veya ")}. Online ödeme alınmaz.
        </p>
      </aside>
    </div>
  );
}

/** Subtotal / delivery / total block shared by cart and checkout. */
export function OrderTotals({ quote, loading }: { quote: Quote | null; loading: boolean }) {
  const s = quote?.settings;
  const range = quote?.feeRange;
  const feeBeforeAddress = !range ? "—" : range.min === range.max ? (range.min === 0 ? "Ücretsiz" : formatTry(range.min)) : `${formatTry(range.min)} – ${formatTry(range.max)}`;
  return (
    <div className="mt-4 space-y-2 text-[15px]">
      <Row label="Ara toplam" value={loading && !quote ? "…" : quote ? formatTry(quote.subtotal) : "—"} />
      <Row
        label={quote?.zone ? `Teslimat (${quote.zone.name})` : "Teslimat"}
        value={
          !quote ? (
            "—"
          ) : quote.outOfArea ? (
            <span className="text-sm text-error">Bölge dışı</span>
          ) : quote.deliveryFee == null ? (
            <span className="text-sm text-ink-600">Adrese göre {feeBeforeAddress}</span>
          ) : quote.deliveryFee === 0 ? (
            <span className="text-success">Ücretsiz</span>
          ) : (
            formatTry(quote.deliveryFee)
          )
        }
      />
      <div className="border-t border-line pt-3">
        <Row
          label={<span className="font-bold text-forest-900">{quote?.deliveryFee == null ? "Toplam (teslimat hariç)" : "Ödenecek toplam"}</span>}
          value={<span className="text-xl font-bold text-forest-900">{quote ? formatTry(quote.total) : "—"}</span>}
        />
        <p className="mt-1 text-right text-xs text-ink-600">KDV dahil</p>
      </div>
      {quote?.freeDeliveryThreshold != null && quote.deliveryFee != null && quote.deliveryFee > 0 && (
        <p className="text-sm text-ink-600">Bu bölgede {formatTry(quote.freeDeliveryThreshold)} ve üzeri siparişlerde teslimat ücretsiz.</p>
      )}
      {s?.deliveryAreaNote && (
        <p className="flex items-start gap-2 text-sm text-ink-600">
          <Truck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
          {s.deliveryAreaNote}
        </p>
      )}
    </div>
  );
}

function Row({ label, value }: { label: React.ReactNode; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-ink-600">{label}</span>
      <span className="text-right font-semibold text-ink-900">{value}</span>
    </div>
  );
}
