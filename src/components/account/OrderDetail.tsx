import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Check, FileText, XCircle } from "lucide-react";
import { OrderReviews, ReorderButton, type Reviewable } from "./OrderExtras";
import { StatusBadge } from "@/components/account/StatusBadge";
import { CancelOrderButton, type CancelTarget } from "@/components/account/CancelOrderButton";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import type { SerializedOrder } from "@/lib/orders/service";
import { CUSTOMER_STATUS_LABEL, ORDER_FLOW, PAYMENT_LABEL } from "@/lib/orders/labels";
import { formatTry } from "@/lib/catalog/query";
import { whatsappUrl } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

const STEPS = ORDER_FLOW;
const fmt = (iso: string) => new Date(iso).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" });

/** Buyer view of one order — account page and guest tracking link. */
export function OrderDetail({
  order: o,
  whatsappNumber,
  isNew,
  back,
  cancel,
  docsBase,
  mail,
  reviewables = [],
}: {
  reviewables?: Reviewable[];
  order: SerializedOrder;
  whatsappNumber: string;
  isNew: boolean;
  back?: { href: string; label: string };
  cancel: CancelTarget;
  docsBase: string;
  mail: boolean;
}) {
  const current = STEPS.indexOf(o.status);
  const STEP_TEXT: Record<string, string> = { PENDING: "Siparişiniz alındı", PREPARING: "Hazırlanıyor", OUT_FOR_DELIVERY: "Kurye yolda", DELIVERED: "Teslim edildi" };
  const stepAt = (s: string) => o.events.find((e) => e.status === s)?.at;
  const payWord = o.paymentMethod === "CASH_ON_DELIVERY" ? "Nakit" : "Kart";
  const orderRef = cancel;
  const waMsg = `Merhaba, ${o.number} numaralı siparişimi web sitesinden verdim. Ad: ${o.customerName}.`;

  return (
    <article aria-labelledby="order-title" className="space-y-6">
      {back && (
        <Link href={back.href} className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-forest-900">
          <ArrowLeft aria-hidden="true" className="h-4 w-4" /> {back.label}
        </Link>
      )}

      {isNew && o.status === "PENDING" && (
        <div role="status" className="rounded-2xl bg-forest-950 p-5 text-white">
          <span aria-hidden="true" className="grid h-14 w-14 place-items-center rounded-full bg-gold-400 text-3xl font-extrabold text-forest-950">
            ✓
          </span>
          <p className="mt-3 font-display text-[28px] font-bold leading-tight">Teşekkürler, siparişiniz alındı</p>
          <p className="mt-1 text-[#d5dfd9]">
            Sipariş no <b className="text-white">{o.number}</b>
          </p>
          <div className="mt-3 rounded-xl bg-forest-900 p-3.5">
            <small className="block text-sm text-[#c9d6cf]">Tahmini teslimat</small>
            <b className="text-xl text-gold-400">{o.delivery.label}</b>
          </div>
          <p className="mt-3 text-lg">
            Kapıda ödenecek: <b>{formatTry(o.total)}</b> ({payWord})
          </p>
          {o.guest && (
            <p className="mt-3 rounded-lg bg-white/10 p-3 text-sm">
              <strong>Bu sayfanın bağlantısını saklayın.</strong> Üye olmadan sipariş verdiğiniz için siparişinizi bu bağlantıyla takip edebilirsiniz
              {mail ? "; bağlantı e-posta adresinize de gönderildi." : "."}
            </p>
          )}
          <a href={whatsappUrl(whatsappNumber, waMsg)} target="_blank" rel="noopener noreferrer" data-wa-source="siparis-onay" className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white px-4 font-bold">
            <WhatsAppIcon className="h-5 w-5" /> WhatsApp’tan bize yazın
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

      {o.status === "CANCELLED" || o.status === "RETURNED" ? (
        <p className="flex items-start gap-2 rounded-card border border-error/30 bg-error/5 p-4 text-ink-900">
          <XCircle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-error" />
          {o.status === "CANCELLED" ? `Bu sipariş iptal edildi.${o.cancelReason ? ` (${o.cancelReason})` : ""}` : "Bu sipariş iade edildi."}
        </p>
      ) : (
        <ol aria-label="Sipariş durumu" className="rounded-2xl border border-[#e6dcc4] bg-white p-5">
          {STEPS.map((st, i) => {
            const done = i <= current;
            const at = stepAt(st);
            return (
              <li key={st} aria-current={i === current ? "step" : undefined} className="relative flex gap-3 pb-4 last:pb-0">
                {i < STEPS.length - 1 && <span aria-hidden="true" className={cn("absolute left-[13px] top-7 h-[calc(100%-28px)] w-0.5", i < current ? "bg-forest-900" : "bg-[#e6dcc4]")} />}
                <span className={cn("z-[1] grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 text-xs font-bold", done ? "border-forest-900 bg-forest-900 text-white" : "border-[#d8cfb8] bg-white text-ink-600")}>
                  {done ? <Check aria-hidden="true" className="h-4 w-4" /> : i + 1}
                </span>
                <span className="pt-0.5">
                  <b className={done ? "text-forest-900" : "font-semibold text-ink-600"}>{STEP_TEXT[st]}</b>
                  {at && <small className="block text-[13px] text-ink-600">{fmt(at)}</small>}
                  {st === "DELIVERED" && !done && <small className="block text-[13px] text-ink-600">{o.delivery.label}</small>}
                </span>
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
            <dt className="text-ink-600">Teslimat ücreti</dt>
            <dd className="font-semibold">{o.deliveryFee == null ? "Mağaza bildirecek" : o.deliveryFee === 0 ? "Ücretsiz" : formatTry(o.deliveryFee)}</dd>
          </div>
          <div className="flex justify-between text-lg">
            <dt className="font-bold text-forest-900">Toplam</dt>
            <dd className="font-bold text-forest-900">{formatTry(o.total)}</dd>
          </div>
          {o.hasUnpricedItems && <p className="text-sm text-ink-600">Fiyatı teyit edilecek ürünler toplam tutara dahil değildir; kesin tutar mağazamız tarafından bildirilir.</p>}
          <p className="pt-1 text-xs text-ink-600">Fiyatlara KDV dahildir.</p>
        </dl>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section aria-labelledby="ship-title" className="rounded-card border border-line bg-white p-5">
          <h3 id="ship-title" className="font-bold text-forest-900">
            Teslimat
          </h3>
          <p className="mt-2 font-semibold text-forest-900">{o.delivery.label}</p>
          <p className="mt-2 text-ink-900">
            {o.customerName} · {o.customerPhoneDisplay}
            <br />
            {o.address.neighbourhood} Mah., {o.address.line}
            <br />
            {o.address.district} / {o.address.city}
          </p>
          {o.note && <p className="mt-3 text-sm text-ink-600">Kuryeye not: {o.note}</p>}
          {o.giftNote && <p className="mt-1 text-sm text-ink-600">Hediye notu: {o.giftNote}</p>}
        </section>
        <section aria-labelledby="pay-title" className="rounded-card border border-line bg-white p-5">
          <h3 id="pay-title" className="font-bold text-forest-900">
            Ödeme
          </h3>
          <p className="mt-2 text-ink-900">{PAYMENT_LABEL[o.paymentMethod]}</p>
          <p className="mt-1 font-semibold text-forest-900">
            Kapıda ödenecek: {formatTry(o.total)} ({payWord})
          </p>
          <p className="mt-1 text-sm text-ink-600">Ödeme, sipariş size teslim edilirken alınır.</p>
        </section>
      </div>

      <OrderReviews items={reviewables} orderRef={orderRef} />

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
              <span className="font-semibold text-forest-900">{CUSTOMER_STATUS_LABEL[e.status]}</span>
              {e.note && e.note !== "Sipariş oluşturuldu" && <span className="text-ink-900">— {e.note}</span>}
            </li>
          ))}
        </ol>
      </section>

      {o.documents.length > 0 && (
        <section aria-labelledby="docs-title" className="rounded-card border border-line bg-white p-5">
          <h3 id="docs-title" className="font-bold text-forest-900">
            Onayladığınız metinler
          </h3>
          <ul className="mt-3 space-y-2 text-sm">
            {o.documents.map((d) => (
              <li key={d.id}>
                <a href={`${docsBase}/${d.id}`} target="_blank" rel="noreferrer" className="inline-flex min-h-[32px] items-center gap-2 font-semibold text-forest-900 underline underline-offset-4">
                  <FileText aria-hidden="true" className="h-4 w-4" /> {d.title}
                </a>
                <span className="ml-2 text-ink-600">({fmt(d.acceptedAt)})</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap items-start gap-3">
        {o.status === "PENDING" && <CancelOrderButton target={cancel} />}
        <ReorderButton items={o.items} />
        <a href={whatsappUrl(whatsappNumber, `Merhaba, ${o.number} numaralı siparişim hakkında bilgi almak istiyorum.`)} target="_blank" rel="noopener noreferrer" data-wa-source="siparis-detay" className="btn-secondary">
          <WhatsAppIcon className="h-6 w-6" /> Sipariş hakkında sor
        </a>
      </div>
    </article>
  );
}
