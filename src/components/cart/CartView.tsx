"use client";

import Image from "next/image";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Clock, MapPin, Minus, Plus, ShoppingBag, ShoppingBasket, Trash2, Truck } from "lucide-react";
import { cn } from "@/lib/utils";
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
      <StatePanel as="h1" icon={ShoppingBag} title="Online sipariş şu anda kapalı" text="Siparişleriniz için WhatsApp üzerinden bize yazabilirsiniz.">
        <a href={whatsappUrl(site.whatsappNumber, GENERIC_MESSAGE)} target="_blank" rel="noopener noreferrer" className="btn-primary">
          <WhatsAppIcon className="h-6 w-6" /> WhatsApp’tan Yaz
        </a>
      </StatePanel>
    );
  }

  if (cart.ready && cart.items.length === 0) {
    return (
      <div className="mx-auto flex max-w-sm flex-col items-center py-14 text-center">
        <h1 className="sr-only">Sepetim</h1>
        <span className="grid h-28 w-28 place-items-center rounded-full bg-white shadow-sm">
          <span className="grid h-[84px] w-[84px] place-items-center rounded-full bg-gold-200">
            <ShoppingBasket aria-hidden="true" className="h-9 w-9 text-forest-950" />
          </span>
        </span>
        <h2 className="mt-5 font-display text-[22px] font-extrabold text-ink-900">Sepetin henüz boş</h2>
        <p className="mt-1.5 text-[15px] text-ink-600">Sevdiğin lezzetleri keşfet, keyif kapına gelsin.</p>
        <Link href="/urunler" className="btn-gold mt-6 w-full rounded-full text-[17px] font-bold">
          Ürünleri keşfet
        </Link>
        <Link href="/#cats-title" className="mt-4 inline-flex min-h-[40px] items-center gap-1 text-[14px] font-bold text-forest-900">
          Kategorilere göz at <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const blocked = !quote || quote.lines.some((l) => !l.orderable) || quote.minOrderShortfall != null;

  const card = "rounded-xl border border-line bg-white";
  return (
    <div className="grid gap-3 pb-28 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8 lg:pb-0">
      <div className="min-w-0 space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-[26px] font-extrabold tracking-[-0.01em] text-ink-900 lg:text-[34px]">Sepetim</h1>
          <button type="button" onClick={() => confirm("Sepetteki tüm ürünler silinsin mi?") && cart.clear()} className="min-h-[40px] text-[14px] font-bold text-gold-600 hover:underline">
            Temizle
          </button>
        </div>

        {/* Address + first delivery slot */}
        <div className={cn(card, "px-4 py-1")}>
          <button type="button" onClick={() => delivery.openPicker()} className="flex min-h-[48px] w-full items-center gap-2.5 text-left">
            <MapPin aria-hidden="true" className="h-5 w-5 shrink-0 text-forest-900" />
            <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-ink-900">
              {a ? `${a.neighbourhood}, ${a.district}${a.street ? ` – ${a.street}${a.buildingNo ? ` No:${a.buildingNo}` : ""}` : ""}` : "Teslimat adresi seçin"}
            </span>
            <span className="shrink-0 text-[14px] font-bold text-gold-600">{a ? "Değiştir" : "Seç"}</span>
          </button>
          {delivery.earliest && (
            <p className="flex min-h-[44px] items-center gap-2.5 border-t border-line text-[14px] text-ink-600">
              <Clock aria-hidden="true" className="h-5 w-5 shrink-0 text-forest-900" />
              İlk teslimat: {delivery.earliest}
            </p>
          )}
        </div>

        {/* Items */}
        <section aria-label="Sepetteki ürünler">
          <ul className={cn(card, "divide-y divide-line")}>
            {cart.items.map((item) => {
              const line = quote?.lines.find((l) => l.slug === item.slug && l.variant === item.variant);
              const image = line?.image ?? item.image;
              return (
                <li key={`${item.slug}|${item.variant}`} className="flex items-center gap-3 p-3">
                  <Link href={`/urun/${item.slug}`} className="relative h-[68px] w-[68px] shrink-0 overflow-hidden rounded-lg bg-cream-100">
                    {image && <Image src={image.src} alt="" fill sizes="68px" className="object-cover" />}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link href={`/urun/${item.slug}`} className="line-clamp-2 text-[15px] font-semibold leading-snug text-ink-900 hover:underline">
                      {line?.name ?? item.name}
                    </Link>
                    <p className="text-[13px] text-ink-600">
                      {item.variant}
                      {line?.unitPrice != null && perKgLabel(item.variant, line.unitPrice) && <span className="ml-1">· {perKgLabel(item.variant, line.unitPrice)}</span>}
                    </p>
                    <p className="font-display text-[17px] font-bold tabular-nums text-ink-900">{loading && !line ? "…" : line?.lineTotal != null ? formatTry(line.lineTotal) : null}</p>
                    {line && !line.orderable && (
                      <p role="alert" className="mt-1 flex items-start gap-1.5 text-[13px] font-medium text-error">
                        <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                        {line.problem} Lütfen sepetten çıkarın.
                      </p>
                    )}
                  </div>
                  <div className="flex h-10 shrink-0 items-center rounded-full bg-gold-400 text-forest-950" role="group" aria-label={`${item.name} adedi`}>
                    <button
                      type="button"
                      onClick={() => (item.qty <= 1 ? cart.remove(item.slug, item.variant) : cart.setQty(item.slug, item.variant, item.qty - 1))}
                      aria-label={item.qty <= 1 ? `${item.name} sepetten çıkar` : "Adedi azalt"}
                      className="grid h-10 w-10 place-items-center"
                    >
                      {item.qty <= 1 ? <Trash2 aria-hidden="true" className="h-4 w-4" /> : <Minus aria-hidden="true" className="h-4 w-4" />}
                    </button>
                    <span className="min-w-[20px] text-center text-[16px] font-bold tabular-nums">{item.qty}</span>
                    <button type="button" onClick={() => cart.setQty(item.slug, item.variant, item.qty + 1)} disabled={item.qty >= 99} aria-label="Adedi artır" className="grid h-10 w-10 place-items-center disabled:opacity-40">
                      <Plus aria-hidden="true" className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          <Link href="/urunler" className="mt-2 inline-flex min-h-[44px] items-center gap-1 text-[14px] font-bold text-forest-900">
            <Plus aria-hidden="true" className="h-4 w-4" /> Ürün ekle
          </Link>
        </section>
      </div>

      <aside aria-label="Sipariş özeti" className="h-fit space-y-3 lg:sticky lg:top-32">
        <div className={cn(card, "p-4")}>
          <h2 className="font-display text-[19px] font-bold text-ink-900">Sipariş özeti</h2>
          {error && <p className="mt-3 text-sm text-error">{error}</p>}
          <OrderTotals quote={quote} loading={loading} />
          {quote?.outOfArea && a && (
            <p role="alert" className="mt-4 rounded-lg bg-error/5 px-3 py-2.5 text-sm font-medium text-error">
              {a.neighbourhood} Mah. için henüz teslimat yapmıyoruz. Listeden teslimat yaptığımız bir mahalle seçin.
            </p>
          )}
          {quote?.minOrderShortfall != null && (
            <p role="alert" className="mt-4 rounded-lg bg-gold-200/60 px-3 py-2.5 text-sm text-forest-950">
              En az sipariş tutarı {formatTry(quote.minOrderAmount!)}. Sepetinize {formatTry(quote.minOrderShortfall)} tutarında daha ürün ekleyin.
            </p>
          )}
        </div>
        <p className="px-1 text-center text-[12.5px] text-ink-600">
          Ödeme {site.orders.pickup.enabled ? "teslimatta ya da mağazadan teslim alırken" : "teslimatta"}: {[site.orders.cash && "nakit", site.orders.card && "kredi/banka kartı"].filter(Boolean).join(" veya ")}. Online ödeme alınmaz.
        </p>
        {/* Desktop button; phones get the fixed bar below */}
        <Link
          href="/siparis"
          aria-disabled={blocked}
          onClick={(e) => blocked && e.preventDefault()}
          className={cn("btn-gold hidden min-h-[54px] w-full rounded-full text-[17px] font-bold lg:flex", blocked && "pointer-events-none opacity-50")}
        >
          Siparişi tamamla{quote ? ` · ${formatTry(quote.total)}` : ""}
        </Link>
      </aside>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white px-4 pt-3 shadow-[0_-6px_20px_rgba(15,42,34,.10)] lg:hidden" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
        <Link
          href="/siparis"
          aria-disabled={blocked}
          onClick={(e) => blocked && e.preventDefault()}
          className={cn("btn-gold min-h-[54px] w-full rounded-full text-[17px] font-bold", blocked && "pointer-events-none opacity-50")}
        >
          Siparişi tamamla{quote ? ` · ${formatTry(quote.total)}` : ""}
        </Link>
      </div>
    </div>
  );
}

/** Subtotal / delivery / total block shared by cart and checkout. */
export function OrderTotals({ quote, loading }: { quote: Quote | null; loading: boolean }) {
  const s = quote?.settings;
  const range = quote?.feeRange;
  const feeBeforeAddress = !range ? "—" : range.min === range.max ? (range.min === 0 ? "Ücretsiz" : formatTry(range.min)) : `${formatTry(range.min)} – ${formatTry(range.max)}`;
  return (
    <div className="mt-3 space-y-2 text-[15px]">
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
          label={<span className="text-[17px] font-bold text-ink-900">{quote?.deliveryFee == null ? "Toplam (teslimat hariç)" : "Toplam"}</span>}
          value={<span className="font-display text-[22px] font-extrabold tabular-nums text-ink-900">{quote ? formatTry(quote.total) : "—"}</span>}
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
