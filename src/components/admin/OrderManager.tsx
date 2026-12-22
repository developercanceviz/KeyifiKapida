"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CalendarClock, FileText, Phone, Printer } from "lucide-react";
import { setOrderNoteAction, updateOrderStatusAction } from "@/app/admin/actions";
import type { SerializedOrder } from "@/lib/orders/service";
import { ORDER_STATUSES, STATUS_LABEL, STATUS_TONE, extraAmount, orderExtras, type OrderStatusKey } from "@/lib/orders/labels";
import { formatTry } from "@/lib/catalog/query";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { whatsappUrl } from "@/lib/whatsapp";
import { Badge, Card, Field, Select, TextArea, TextInput, btn, useToast } from "./ui";

const NEXT: Partial<Record<OrderStatusKey, { to: OrderStatusKey; label: string }>> = {
  PENDING: { to: "PREPARING", label: "Onayla, hazırlamaya başla" },
  PREPARING: { to: "OUT_FOR_DELIVERY", label: "Yola çıktı" },
  OUT_FOR_DELIVERY: { to: "DELIVERED", label: "Teslim edildi" },
};

const fmt = (iso: string) => new Date(iso).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" });

export function OrderManager({ order: o }: { order: SerializedOrder }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [status, setStatus] = useState<OrderStatusKey>(o.status);
  const [note, setNote] = useState("");
  const [adminNote, setAdminNote] = useState(o.adminNote ?? "");
  const next = NEXT[o.status];

  const change = (to: OrderStatusKey, n?: string) =>
    start(async () => {
      const r = await updateOrderStatusAction(o.id, to, n);
      if (!r.ok) return toast("error", r.error);
      toast("ok", `${o.number}: ${STATUS_LABEL[to]}`);
      setNote("");
      router.refresh();
    });

  const waText = `Merhaba ${o.customerName.split(" ")[0]}, Keyfi Kapıda’dan yazıyoruz. ${o.number} numaralı siparişinizin durumu: ${STATUS_LABEL[o.status]}.`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex flex-wrap items-center gap-3 font-display text-[28px] font-semibold text-forest-900">
            {o.number} <Badge tone={STATUS_TONE[o.status]}>{STATUS_LABEL[o.status]}</Badge>
          </h1>
          <p className="mt-1 text-sm text-ink-600">
            {fmt(o.createdAt)} · {o.paymentText} {o.guest && <Badge>Üyeliksiz</Badge>} {o.pickup && <Badge tone="gold">Mağazadan teslim</Badge>}
          </p>
          <p className="mt-2 flex items-center gap-2 text-base font-semibold text-forest-900">
            <CalendarClock className="h-5 w-5 text-gold-600" /> {o.pickup ? "Mağazadan teslim alma" : "Teslimat"}: {o.delivery.label}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <a href={`tel:+${o.customerPhone}`} className={btn.secondary}>
            <Phone className="h-4 w-4" /> Ara
          </a>
          <a href={whatsappUrl(o.customerPhone, waText)} target="_blank" rel="noopener noreferrer" className={btn.secondary}>
            <WhatsAppIcon className="h-5 w-5" /> WhatsApp
          </a>
          <button type="button" onClick={() => window.print()} className={btn.secondary}>
            <Printer className="h-4 w-4" /> Yazdır
          </button>
        </div>
      </div>

      {o.status === "DELIVERED" && (
        <Card className="print:hidden">
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              const reason = window.prompt("İade nedeni (müşteri görür):", "Müşteri iade etti");
              if (reason !== null) change("RETURNED", reason.trim() || undefined);
            }}
            className={btn.secondary}
          >
            İade olarak işaretle
          </button>
        </Card>
      )}

      {o.status !== "CANCELLED" && o.status !== "DELIVERED" && o.status !== "RETURNED" && (
        <Card className="print:hidden">
          <div className="flex flex-wrap items-center gap-3">
            {next && (
              <button type="button" disabled={pending} onClick={() => change(next.to)} className={btn.primary}>
                {next.label} →
              </button>
            )}
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                const reason = window.prompt("İptal nedeni (müşteri görür):", "Stok yetersiz");
                if (reason !== null) change("CANCELLED", reason.trim() || undefined);
              }}
              className={btn.danger}
            >
              Siparişi iptal et
            </button>
          </div>
          {o.status === "PENDING" && o.hasUnpricedItems && (
            <p className="mt-3 text-sm text-ink-600">Bu siparişte fiyatı girilmemiş ürün var. Onaylamadan önce müşteriyi arayıp kesin tutarı bildirin.</p>
          )}
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <Card title="Ürünler" className="lg:col-span-3">
          <ul className="divide-y divide-line">
            {o.items.map((i) => (
              <li key={i.id} className="flex items-center gap-3 py-3">
                <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-md bg-cream-100 print:hidden">{i.image && <Image src={i.image} alt="" fill sizes="48px" className="object-cover" />}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-forest-900">{i.name}</span>
                  <span className="text-sm text-ink-600">
                    {i.variant} × <strong className="text-ink-900">{i.qty}</strong>
                    {i.unitPrice != null && ` · birim ${formatTry(i.unitPrice)}`}
                  </span>
                </span>
                <span className="shrink-0 font-semibold">{i.lineTotal != null ? formatTry(i.lineTotal) : <Badge tone="warn">Fiyat yok</Badge>}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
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
              <dt className="text-ink-600">{o.pickup ? "Teslim" : `Teslimat (${o.delivery.zone})`}</dt>
              <dd className="font-semibold">{o.pickup ? "Mağazadan" : o.deliveryFee == null ? "Belirtilmedi" : o.deliveryFee === 0 ? "Ücretsiz" : formatTry(o.deliveryFee)}</dd>
            </div>
            <div className="flex justify-between text-base">
              <dt className="font-bold">Tahsil edilecek ({o.paymentMethod === "CASH_ON_DELIVERY" ? "nakit" : "kart"})</dt>
              <dd className="font-bold text-forest-900">
                {formatTry(o.total)}
                {o.hasUnpricedItems && " + fiyatsız ürünler"}
              </dd>
            </div>
          </dl>
        </Card>

        <div className="space-y-6 lg:col-span-2">
          <Card title={o.pickup ? "Mağazadan teslim alacak" : "Teslimat"}>
            <p className="font-semibold">{o.customerName}</p>
            <p className="text-sm">
              <a href={`tel:+${o.customerPhone}`} className="underline underline-offset-4">
                {o.customerPhoneDisplay}
              </a>{" "}
              · {o.customerEmail}
            </p>
            {o.pickup ? (
              <p className="mt-2 rounded-lg bg-cream-100 px-3 py-2 text-sm font-semibold text-forest-900">Müşteri siparişi mağazadan alacak; kurye gerekmez.</p>
            ) : (
              <p className="mt-2 text-sm">
                {o.address.neighbourhood} Mah., {o.address.line}
                <br />
                {o.address.district} / {o.address.city}
              </p>
            )}
            {!o.pickup && <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${o.address.neighbourhood} ${o.address.line} ${o.address.district} ${o.address.city}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block text-sm font-semibold text-forest-900 underline underline-offset-4 print:hidden"
            >
              Haritada aç
            </a>}
            {o.giftWrap && (
              <p className="mt-3 rounded-lg bg-gold-200/40 px-3 py-2 text-sm font-semibold">🎁 Hediye paketi yapılacak</p>
            )}
            {o.note && (
              <p className="mt-3 rounded-lg bg-gold-200/40 px-3 py-2 text-sm">
                <strong>Kuryeye not:</strong> {o.note}
              </p>
            )}
            {o.giftNote && (
              <p className="mt-2 rounded-lg bg-cream-100 px-3 py-2 text-sm">
                <strong>🎁 Hediye notu (pakete eklenecek):</strong> {o.giftNote}
              </p>
            )}
          </Card>

          {o.documents.length > 0 && (
            <Card title="Onaylanan metinler" description="Müşterinin sipariş anında onayladığı metinler (en az 3 yıl saklanır)." className="print:hidden">
              <ul className="space-y-2 text-sm">
                {o.documents.map((d) => (
                  <li key={d.id}>
                    <a href={`/admin/siparisler/${o.id}/belge/${d.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 font-semibold text-forest-900 underline underline-offset-4">
                      <FileText className="h-4 w-4" /> {d.title}
                    </a>
                    <span className="block text-xs text-ink-600">Onay: {fmt(d.acceptedAt)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card title="Mağaza notu" description="Yalnızca yöneticiler görür." className="print:hidden">
            <TextArea value={adminNote} onChange={(e) => setAdminNote(e.target.value)} maxLength={1000} aria-label="Mağaza notu" />
            <button
              type="button"
              disabled={pending}
              className={`${btn.secondary} mt-2`}
              onClick={() =>
                start(async () => {
                  const r = await setOrderNoteAction(o.id, adminNote);
                  toast(r.ok ? "ok" : "error", r.ok ? r.message ?? "Kaydedildi" : r.error);
                })
              }
            >
              Notu kaydet
            </button>
          </Card>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 print:hidden">
        <Card title="Durumu elle değiştir" description="Müşteri hesabında görünür; e-posta ayarlıysa müşteriye bildirilir.">
          <div className="grid gap-3">
            <Field label="Yeni durum">
              {(id) => (
                <Select id={id} value={status} onChange={(e) => setStatus(e.target.value as OrderStatusKey)}>
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABEL[s]}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Not (isteğe bağlı, müşteri görür)">{(id) => <TextInput id={id} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />}</Field>
            <button type="button" disabled={pending || status === o.status} onClick={() => change(status, note.trim() || undefined)} className={btn.primary}>
              Durumu kaydet
            </button>
          </div>
        </Card>

        <Card title="Geçmiş">
          <ol className="space-y-2 text-sm">
            {o.events.map((e, i) => (
              <li key={i} className="flex flex-wrap gap-x-2">
                <time className="text-ink-600" dateTime={e.at}>
                  {fmt(e.at)}
                </time>
                <span className="font-semibold">{STATUS_LABEL[e.status]}</span>
                <span className="text-ink-600">({e.actor})</span>
                {e.note && <span>— {e.note}</span>}
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  );
}
