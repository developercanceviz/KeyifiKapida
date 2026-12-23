import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Banknote, Bike, Check, CheckCircle2, Clock, FileText, Home, MapPin, PackageOpen, ReceiptText, XCircle } from "lucide-react";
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
const STEP_ICON = { PENDING: ReceiptText, PREPARING: PackageOpen, OUT_FOR_DELIVERY: Bike, DELIVERED: Home } as const;
const HEADLINE: Record<string, string> = { PENDING: "Siparişiniz alındı", PREPARING: "Siparişiniz hazırlanıyor", OUT_FOR_DELIVERY: "Siparişiniz yolda", DELIVERED: "Siparişiniz teslim edildi" };
const card = "rounded-xl border border-line bg-white p-4 sm:p-5";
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
    <article aria-labelledby="order-title" className="space-y-4 [overflow-wrap:anywhere] sm:space-y-5">
      {back && (
        <Link href={back.href} className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-forest-900">
          <ArrowLeft aria-hidden="true" className="h-4 w-4" /> {back.label}
        </Link>
      )}

      {isNew && o.status === "PENDING" && (
        <div role="status" className="text-center">
          <span className="mx-auto grid h-[72px] w-[72px] place-items-center rounded-full bg-gold-200">
            <CheckCircle2 aria-hidden="true" className="h-10 w-10 text-forest-900" />
          </span>
          <p className="mt-4 font-display text-[26px] font-extrabold text-ink-900">Siparişiniz alındı</p>
          <p className="mx-auto mt-1 max-w-md text-[15px] text-ink-600">
            Sipariş numaranız <strong className="text-ink-900">{o.number}</strong>. Siparişinizi hazırlamaya başladığımızda durum bu sayfada güncellenir; gerekirse sizi {o.customerPhoneDisplay} numarasından arayabiliriz.
          </p>
          <p className="mx-auto mt-2 max-w-md text-[15px] text-ink-600">
            {o.pickup
              ? `Ödemeyi siparişinizi mağazadan teslim alırken, mağazada ${o.paymentMethod === "CASH_ON_DELIVERY" ? "nakit" : "kartla"} yapacaksınız.`
              : `Ödemeyi teslimatta ${o.paymentMethod === "CASH_ON_DELIVERY" ? "nakit" : "kartla"} yapacaksınız.`}
          </p>
          {o.guest && (
            <p className="mx-auto mt-3 max-w-md rounded-xl bg-gold-200/60 p-3 text-left text-sm text-ink-900">
              <strong>Bu sayfanın bağlantısını saklayın.</strong> Üye olmadan sipariş verdiğiniz için siparişinizi bu bağlantıyla takip edebilirsiniz
              {mail ? "; bağlantı e-posta adresinize de gönderildi." : "."}
            </p>
          )}
          <div className="mx-auto mt-4 flex max-w-md flex-col gap-2">
            <Link href="/" className="btn-gold w-full">
              Alışverişe devam et
            </Link>
            <a href={whatsappUrl(whatsappNumber, waMsg)} target="_blank" rel="noopener noreferrer" data-wa-source="siparis-onay" className="btn-secondary w-full">
              <WhatsAppIcon className="h-6 w-6" /> Siparişimi WhatsApp’tan da bildir
            </a>
          </div>
        </div>
      )}

      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="order-title" className="font-display text-[24px] font-extrabold text-ink-900 sm:text-[28px]">
            Sipariş {o.number}
          </h2>
          <p className="text-sm text-ink-600">{fmt(o.createdAt)}</p>
        </div>
        <StatusBadge status={o.status} className="px-3 py-1.5 text-sm" />
      </header>

      {o.status === "CANCELLED" || o.status === "RETURNED" ? (
        <p className="flex items-start gap-2 rounded-xl border border-error/30 bg-error/5 p-4 text-ink-900">
          <XCircle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-error" />
          {o.status === "CANCELLED" ? `Bu sipariş iptal edildi.${o.cancelReason ? ` (${o.cancelReason})` : ""}` : "Bu sipariş iade edildi."}
        </p>
      ) : (
        <section aria-label="Sipariş durumu" className={card}>
          <p className="font-display text-[19px] font-bold text-ink-900">{HEADLINE[o.status]}</p>
          <ol className="mt-3">
            {STEPS.map((st, i) => {
              const done = i < current;
              const now = i === current;
              const Icon = STEP_ICON[st as keyof typeof STEP_ICON];
              return (
                <li key={st} aria-current={now ? "step" : undefined} className="relative flex items-center gap-3 pb-4 last:pb-0">
                  {i < STEPS.length - 1 && <span aria-hidden="true" className={cn("absolute left-[17px] top-9 h-[calc(100%-28px)] w-0.5", i < current ? "bg-forest-900" : "bg-line")} />}
                  <span className={cn("relative grid h-9 w-9 shrink-0 place-items-center rounded-full", done ? "bg-forest-900 text-cream-50" : now ? "bg-gold-200 text-forest-950 ring-2 ring-gold-400" : "bg-cream-100 text-ink-600")}>
                    {done ? <Check aria-hidden="true" className="h-4 w-4" /> : <Icon aria-hidden="true" className="h-4 w-4" />}
                  </span>
                  <span className={cn("min-w-0 flex-1 text-[15px]", done || now ? "font-bold text-ink-900" : "text-ink-600")}>{CUSTOMER_STATUS_LABEL[st]}</span>
                  {done && <span className="text-xs font-bold text-success">Tamamlandı</span>}
                  {now && <span className="rounded-full bg-gold-200 px-2 py-0.5 text-xs font-bold text-forest-950">Güncel</span>}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <section aria-labelledby="items-title" className={card}>
        <h3 id="items-title" className="font-display text-[17px] font-bold text-ink-900">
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

      <section aria-labelledby="ship-title" className={card}>
        <h3 id="ship-title" className="sr-only">
          {o.pickup ? "Mağazadan teslim alma" : "Teslimat"} ve ödeme
        </h3>
        <dl className="divide-y divide-line text-[15px]">
          <div className="flex gap-3 pb-3">
            <dt className="flex w-[42%] shrink-0 items-start gap-2 text-ink-600">
              <MapPin aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" /> {o.pickup ? "Teslim alma yeri" : "Teslimat adresi"}
            </dt>
            <dd className="min-w-0 flex-1 text-right font-semibold text-ink-900">
              {o.address.neighbourhood} Mah., {o.address.line}, {o.address.district} / {o.address.city}
              <span className="block text-sm font-normal text-ink-600">
                {o.customerName} · {o.customerPhoneDisplay}
              </span>
            </dd>
          </div>
          <div className="flex gap-3 py-3">
            <dt className="flex w-[42%] shrink-0 items-start gap-2 text-ink-600">
              <Clock aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" /> {o.pickup ? "Teslim alma" : "Teslimat zamanı"}
            </dt>
            <dd className="min-w-0 flex-1 text-right font-semibold text-ink-900">{o.delivery.label}</dd>
          </div>
          <div className="flex gap-3 pt-3">
            <dt className="flex w-[42%] shrink-0 items-start gap-2 text-ink-600">
              <Banknote aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" /> Ödeme
            </dt>
            <dd className="min-w-0 flex-1 text-right font-semibold text-ink-900">{o.paymentText}</dd>
          </div>
        </dl>
        {o.pickup && <p className="mt-3 text-sm text-ink-600">Siparişiniz hazır olduğunda size haber verilir; seçtiğiniz saat aralığında mağazamızdan alabilirsiniz.</p>}
        {o.giftWrap && <p className="mt-3 text-sm text-ink-600">Hediye paketi yapılacak.</p>}
        {o.note && <p className="mt-2 text-sm text-ink-600">Not: {o.note}</p>}
        {o.giftNote && <p className="mt-1 text-sm text-ink-600">Hediye notu: {o.giftNote}</p>}
      </section>

      <OrderReviews items={reviewables} orderRef={cancel} />

      <section aria-labelledby="hist-title" className={card}>
        <h3 id="hist-title" className="font-display text-[17px] font-bold text-ink-900">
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
        <section aria-labelledby="docs-title" className={card}>
          <h3 id="docs-title" className="font-display text-[17px] font-bold text-ink-900">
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
