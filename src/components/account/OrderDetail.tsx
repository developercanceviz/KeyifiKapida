import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Check, CheckCircle2, FileText, XCircle } from "lucide-react";
import { StatusBadge } from "@/components/account/StatusBadge";
import { CancelOrderButton, type CancelTarget } from "@/components/account/CancelOrderButton";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import type { SerializedOrder } from "@/lib/orders/service";
import { CUSTOMER_STATUS_LABEL, ORDER_FLOW, extraAmount, orderExtras } from "@/lib/orders/labels";
import { formatTry } from "@/lib/catalog/query";
import { whatsappUrl } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import { OrderReviews, ReorderButton, type Reviewable } from "./OrderExtras";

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
  const waMsg = `Merhaba, ${o.number} numaralı siparişimi web sitesinden verdim. Ad: ${o.customerName}.`;

  return (
    <article aria-labelledby="order-title" className="space-y-6 [overflow-wrap:anywhere]">
      {back && (
        <Link href={back.href} className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-forest-900">
          <ArrowLeft aria-hidden="true" className="h-4 w-4" /> {back.label}
        </Link>
      )}

      {isNew && o.status === "PENDING" && (
        <div role="status" className="rounded-card border border-success/30 bg-success/5 p-5">
          <p className="flex items-center gap-2 text-lg font-bold text-success">
            <CheckCircle2 aria-hidden="true" className="h-6 w-6" /> Siparişiniz alındı
          </p>
          <p className="mt-2 text-ink-900">
            Sipariş numaranız <strong>{o.number}</strong>. {o.pickup ? "Teslim alma" : "Teslimat"}: <strong>{o.delivery.label}</strong>.{" "}
            {o.pickup
              ? `Ödemeyi siparişinizi mağazadan teslim alırken, mağazada ${o.paymentMethod === "CASH_ON_DELIVERY" ? "nakit" : "kartla"} yapacaksınız.`
              : `Ödemeyi teslimatta ${o.paymentMethod === "CASH_ON_DELIVERY" ? "nakit" : "kartla"} yapacaksınız.`} Mağazamız siparişinizi hazırlamaya başladığında durum bu sayfada güncellenir; gerekirse sizi {o.customerPhoneDisplay} numarasından arayabiliriz.
          </p>
          {o.guest && (
            <p className="mt-2 rounded-md bg-white/70 p-3 text-sm text-ink-900">
              <strong>Bu sayfanın bağlantısını saklayın.</strong> Üye olmadan sipariş verdiğiniz için siparişinizi bu bağlantıyla takip edebilirsiniz
              {mail ? "; bağlantı e-posta adresinize de gönderildi." : "."}
            </p>
          )}
          <a href={whatsappUrl(whatsappNumber, waMsg)} target="_blank" rel="noopener noreferrer" data-wa-source="siparis-onay" className="btn-secondary mt-4">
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

      {o.status === "CANCELLED" || o.status === "RETURNED" ? (
        <p className="flex items-start gap-2 rounded-card border border-error/30 bg-error/5 p-4 text-ink-900">
          <XCircle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-error" />
          {o.status === "CANCELLED" ? `Bu sipariş iptal edildi.${o.cancelReason ? ` (${o.cancelReason})` : ""}` : "Bu sipariş iade edildi."}
        </p>
      ) : (
        <ol aria-label="Sipariş durumu" className="grid grid-cols-4 gap-1 rounded-card border border-line bg-white p-4">
          {STEPS.map((s, i) => {
            const done = i <= current;
            return (
              <li key={s} aria-current={i === current ? "step" : undefined} className="flex flex-col items-center gap-2 text-center">
                <span className={cn("flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm font-bold", done ? "border-forest-900 bg-forest-900 text-cream-50" : "border-line text-ink-600")}>
                  {done ? <Check aria-hidden="true" className="h-4 w-4" /> : i + 1}
                </span>
                <span className={cn("text-[11px] leading-tight sm:text-xs", done ? "font-semibold text-forest-900" : "text-ink-600")}>{CUSTOMER_STATUS_LABEL[s]}</span>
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
          {orderExtras(o).map((x) => (
            <div key={x.label} className="flex justify-between">
              <dt className="text-ink-600">{x.label}</dt>
              <dd className={`font-semibold ${x.amount < 0 ? "text-success" : ""}`}>{extraAmount(x.amount, formatTry)}</dd>
            </div>
          ))}
          <div className="flex justify-between">
            <dt className="text-ink-600">{o.pickup ? "Teslim" : "Teslimat ücreti"}</dt>
            <dd className="font-semibold">{o.pickup ? "Mağazadan (ücretsiz)" : o.deliveryFee == null ? "Mağaza bildirecek" : o.deliveryFee === 0 ? "Ücretsiz" : formatTry(o.deliveryFee)}</dd>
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
            {o.pickup ? "Mağazadan teslim alma" : "Teslimat"}
          </h3>
          <p className="mt-2 font-semibold text-forest-900">{o.delivery.label}</p>
          <p className="mt-2 text-ink-900">
            {o.customerName} · {o.customerPhoneDisplay}
            <br />
            {o.pickup ? "Mağazamız: " : ""}
            {o.address.neighbourhood} Mah., {o.address.line}
            <br />
            {o.address.district} / {o.address.city}
          </p>
          {o.pickup && <p className="mt-2 text-sm text-ink-600">Siparişiniz hazır olduğunda size haber verilir; seçtiğiniz saat aralığında mağazamızdan alabilirsiniz.</p>}
          {o.giftWrap && <p className="mt-3 text-sm text-ink-600">Hediye paketi yapılacak.</p>}
          {o.note && <p className="mt-3 text-sm text-ink-600">Not: {o.note}</p>}
          {o.giftNote && <p className="mt-1 text-sm text-ink-600">Hediye notu: {o.giftNote}</p>}
        </section>
        <section aria-labelledby="pay-title" className="rounded-card border border-line bg-white p-5">
          <h3 id="pay-title" className="font-bold text-forest-900">
            Ödeme
          </h3>
          <p className="mt-2 text-ink-900">{o.paymentText}</p>
          <p className="mt-1 text-sm text-ink-600">{o.pickup ? "Ödemeyi siparişinizi mağazadan alırken yaparsınız." : "Ödeme, sipariş size teslim edilirken alınır."}</p>
        </section>
      </div>

      <OrderReviews items={reviewables} orderRef={cancel} />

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
