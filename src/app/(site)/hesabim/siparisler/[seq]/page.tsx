import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, CheckCircle2, XCircle } from "lucide-react";
import { StatusBadge } from "@/components/account/StatusBadge";
import { CancelOrderButton } from "@/components/account/CancelOrderButton";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { requireCustomer } from "@/lib/customer/auth";
import { getCustomerOrder } from "@/lib/orders/service";
import { PAYMENT_LABEL, STATUS_LABEL, type OrderStatusKey } from "@/lib/orders/labels";
import { formatTry } from "@/lib/catalog/query";
import { getSettings } from "@/lib/settings";
import { whatsappUrl } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

const STEPS: OrderStatusKey[] = ["PENDING", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"];
const fmt = (iso: string) => new Date(iso).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" });

export default async function OrderDetailPage({ params, searchParams }: { params: { seq: string }; searchParams: { yeni?: string } }) {
  const c = await requireCustomer(`/hesabim/siparisler/${params.seq}`);
  const seq = Number(params.seq);
  if (!Number.isInteger(seq) || seq < 1) notFound();
  const [o, settings] = await Promise.all([getCustomerOrder(c.id, seq), getSettings()]);
  if (!o) notFound();
  const current = STEPS.indexOf(o.status);
  const waMsg = `Merhaba, ${o.number} numaralı siparişimi web sitesinden verdim. Ad: ${o.customerName}.`;

  return (
    <article aria-labelledby="order-title" className="space-y-6">
      <Link href="/hesabim" className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-forest-900">
        <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Siparişlerim
      </Link>

      {searchParams.yeni === "1" && o.status === "PENDING" && (
        <div role="status" className="rounded-card border border-success/30 bg-success/5 p-5">
          <p className="flex items-center gap-2 text-lg font-bold text-success">
            <CheckCircle2 aria-hidden="true" className="h-6 w-6" /> Siparişiniz alındı
          </p>
          <p className="mt-2 text-ink-900">
            Sipariş numaranız <strong>{o.number}</strong>. Mağazamız siparişinizi kontrol edip onayladığında durum bu sayfada güncellenir; gerekirse sizi {o.customerPhoneDisplay} numarasından arayabiliriz.
          </p>
          <a href={whatsappUrl(settings.whatsappNumber, waMsg)} target="_blank" rel="noopener noreferrer" data-wa-source="siparis-onay" className="btn-secondary mt-4">
            <WhatsAppIcon className="h-6 w-6" /> Siparişimi WhatsApp’tan da bildir
          </a>
        </div>
      )}

      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="order-title" className="font-display text-[28px] text-forest-900">
            Sipariş {o.number}
          </h2>
          <p className="text-sm text-ink-600">{fmt(o.createdAt)}</p>
        </div>
        <StatusBadge status={o.status} className="px-3 py-1.5 text-sm" />
      </header>

      {o.status === "CANCELLED" ? (
        <p className="flex items-start gap-2 rounded-card border border-error/30 bg-error/5 p-4 text-ink-900">
          <XCircle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-error" />
          Bu sipariş iptal edildi.{o.cancelReason ? ` (${o.cancelReason})` : ""}
        </p>
      ) : (
        <ol aria-label="Sipariş durumu" className="grid grid-cols-5 gap-1 rounded-card border border-line bg-white p-4">
          {STEPS.map((s, i) => {
            const done = i <= current;
            return (
              <li key={s} aria-current={i === current ? "step" : undefined} className="flex flex-col items-center gap-2 text-center">
                <span className={cn("flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm font-bold", done ? "border-forest-900 bg-forest-900 text-cream-50" : "border-line text-ink-600")}>
                  {done ? <Check aria-hidden="true" className="h-4 w-4" /> : i + 1}
                </span>
                <span className={cn("text-[11px] leading-tight sm:text-xs", done ? "font-semibold text-forest-900" : "text-ink-600")}>{STATUS_LABEL[s]}</span>
              </li>
            );
          })}
        </ol>
      )}

      <section aria-labelledby="items-title" className="rounded-card border border-line bg-white p-5">
        <h3 id="items-title" className="font-bold text-forest-900">
          Ürünler
        </h3>
        <ul className="mt-3 divide-y divide-line">
          {o.items.map((i) => (
            <li key={i.id} className="flex items-center gap-3 py-3">
              <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md bg-cream-100">{i.image && <Image src={i.image} alt="" fill sizes="56px" className="object-cover" />}</span>
              <span className="min-w-0 flex-1">
                <Link href={`/urun/${i.slug}`} className="font-semibold text-forest-900 hover:underline">
                  {i.name}
                </Link>
                <span className="block text-sm text-ink-600">
                  {i.variant} × {i.qty}
                  {i.unitPrice != null && ` · ${formatTry(i.unitPrice)}`}
                </span>
              </span>
              <span className="shrink-0 font-semibold">{i.lineTotal != null ? formatTry(i.lineTotal) : <span className="text-sm font-medium text-ink-600">Teyit edilecek</span>}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1.5 border-t border-line pt-3 text-[15px]">
          <div className="flex justify-between">
            <dt className="text-ink-600">Ara toplam</dt>
            <dd className="font-semibold">{formatTry(o.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink-600">Teslimat</dt>
            <dd className="font-semibold">{o.deliveryFee == null ? "Mağaza bildirecek" : o.deliveryFee === 0 ? "Ücretsiz" : formatTry(o.deliveryFee)}</dd>
          </div>
          <div className="flex justify-between text-lg">
            <dt className="font-bold text-forest-900">Toplam</dt>
            <dd className="font-bold text-forest-900">{formatTry(o.total)}</dd>
          </div>
          {o.hasUnpricedItems && <p className="text-sm text-ink-600">Fiyatı teyit edilecek ürünler toplam tutara dahil değildir; kesin tutar mağazamız tarafından bildirilir.</p>}
        </dl>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section aria-labelledby="ship-title" className="rounded-card border border-line bg-white p-5">
          <h3 id="ship-title" className="font-bold text-forest-900">
            Teslimat adresi
          </h3>
          <p className="mt-2 text-ink-900">
            {o.customerName} · {o.customerPhoneDisplay}
            <br />
            {o.address.neighbourhood}, {o.address.line}
            <br />
            {o.address.district} / {o.address.city}
          </p>
          {o.note && <p className="mt-3 text-sm text-ink-600">Not: {o.note}</p>}
        </section>
        <section aria-labelledby="pay-title" className="rounded-card border border-line bg-white p-5">
          <h3 id="pay-title" className="font-bold text-forest-900">
            Ödeme
          </h3>
          <p className="mt-2 text-ink-900">{PAYMENT_LABEL[o.paymentMethod]}</p>
          <p className="mt-1 text-sm text-ink-600">Ödeme, sipariş size teslim edilirken alınır.</p>
        </section>
      </div>

      <section aria-labelledby="hist-title" className="rounded-card border border-line bg-white p-5">
        <h3 id="hist-title" className="font-bold text-forest-900">
          Sipariş geçmişi
        </h3>
        <ol className="mt-3 space-y-2 text-sm">
          {o.events.map((e, i) => (
            <li key={i} className="flex flex-wrap gap-x-3">
              <time className="text-ink-600" dateTime={e.at}>
                {fmt(e.at)}
              </time>
              <span className="font-semibold text-forest-900">{STATUS_LABEL[e.status]}</span>
              {e.note && e.note !== "Sipariş oluşturuldu" && <span className="text-ink-900">— {e.note}</span>}
            </li>
          ))}
        </ol>
      </section>

      <div className="flex flex-wrap items-start gap-3">
        {o.status === "PENDING" && <CancelOrderButton seq={o.seq} />}
        <a href={whatsappUrl(settings.whatsappNumber, `Merhaba, ${o.number} numaralı siparişim hakkında bilgi almak istiyorum.`)} target="_blank" rel="noopener noreferrer" data-wa-source="siparis-detay" className="btn-secondary">
          <WhatsAppIcon className="h-6 w-6" /> Sipariş hakkında sor
        </a>
      </div>
    </article>
  );
}
