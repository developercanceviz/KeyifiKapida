import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Badge, Card, PageTitle } from "@/components/admin/ui";
import { btn } from "@/components/admin/btn";
import { PrintButton } from "@/components/admin/PrintButton";
import { formatTry } from "@/lib/catalog/query";
import { addDays, istanbulDate } from "@/lib/delivery/shared";
import { courierDay } from "@/lib/orders/service";
import { PAYMENT_SHORT, STATUS_LABEL, STATUS_TONE, formatDeliveryDay } from "@/lib/orders/labels";

export const metadata = { title: "Kurye Listesi" };
export const dynamic = "force-dynamic";

export default async function CourierPage({ searchParams }: { searchParams: { tarih?: string } }) {
  const today = istanbulDate();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.tarih ?? "") ? searchParams.tarih! : today;
  const day = await courierDay(date);
  const dayTitle = formatDeliveryDay(date);
  // Courier runs first, then the orders collected at the shop.
  const groupOf = (o: (typeof day.run)[number]) => `${o.pickup ? "Mağazadan teslim · " : ""}${o.delivery.start}–${o.delivery.end}`;
  const slots = Array.from(new Set([...day.run.filter((o) => !o.pickup), ...day.run.filter((o) => o.pickup)].map(groupOf)));

  return (
    <>
      <PageTitle title="Kurye Listesi" description="Seçilen teslimat gününün siparişleri ve gün sonu nakit / kart toplamları." actions={<PrintButton label="Listeyi yazdır" />} />

      <div className="mb-6 flex flex-wrap items-center gap-2 print:hidden">
        <Link href={`/admin/kurye?tarih=${addDays(date, -1)}`} className={btn.secondary} aria-label="Önceki gün">
          <ChevronLeft className="h-4 w-4" />
        </Link>
        <form className="flex items-center gap-2">
          <label htmlFor="tarih" className="sr-only">
            Tarih
          </label>
          <input id="tarih" name="tarih" type="date" defaultValue={date} className="min-h-[42px] rounded-lg border border-line bg-white px-3" />
          <button type="submit" className={btn.secondary}>
            Göster
          </button>
        </form>
        <Link href={`/admin/kurye?tarih=${addDays(date, 1)}`} className={btn.secondary} aria-label="Sonraki gün">
          <ChevronRight className="h-4 w-4" />
        </Link>
        {date !== today && (
          <Link href="/admin/kurye" className={btn.ghost}>
            Bugün
          </Link>
        )}
      </div>

      <h2 className="mb-4 font-display text-2xl text-forest-900">{dayTitle}</h2>

      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <Totals title="Bu günün siparişleri" note={`${day.expected.count} sipariş (iptal/iade hariç)`} cash={day.expected.cash} card={day.expected.card} />
        <Totals title="Tahsil edilen (teslim edildi)" note={`${day.collected.count} sipariş`} cash={day.collected.cash} card={day.collected.card} strong />
        <Totals title="Henüz teslim edilmedi" note={`${day.outstanding.count} sipariş`} cash={day.outstanding.cash} card={day.outstanding.card} />
      </div>

      {day.run.length === 0 ? (
        <Card>
          <p className="text-ink-600">Bu güne teslim edilecek sipariş yok.</p>
        </Card>
      ) : (
        slots.map((slot) => {
          const list = day.run.filter((o) => groupOf(o) === slot);
          return (
            <Card key={slot} title={`${slot} · ${list.length} sipariş`} className="mb-6 break-inside-avoid">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="border-b border-line text-xs uppercase tracking-wide text-ink-600">
                    <tr>
                      <th className="py-2 pr-3">Sipariş</th>
                      <th className="py-2 pr-3">Alıcı / telefon</th>
                      <th className="py-2 pr-3">Adres</th>
                      <th className="py-2 pr-3 text-right">Alınacak</th>
                      <th className="py-2 pr-3">Ödeme</th>
                      <th className="py-2">Durum</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line align-top">
                    {list.map((o) => (
                      <tr key={o.id}>
                        <td className="py-3 pr-3 font-semibold">
                          <Link href={`/admin/siparisler/${o.id}`} className="underline underline-offset-2">
                            {o.number}
                          </Link>
                          <div className="text-xs font-normal text-ink-600">{o.items.reduce((t, i) => t + i.qty, 0)} ürün</div>
                        </td>
                        <td className="py-3 pr-3">
                          {o.customerName}
                          <div>
                            <a href={`tel:+${o.customerPhone}`} className="underline underline-offset-2">
                              {o.customerPhoneDisplay}
                            </a>
                          </div>
                        </td>
                        <td className="py-3 pr-3">
                          {o.pickup ? (
                            <b className="text-forest-900">Mağazadan teslim alacak</b>
                          ) : (
                            <>
                              {o.address.neighbourhood} Mah., {o.address.line}
                              <div className="text-xs text-ink-600">
                                {o.address.district} / {o.address.city} · {o.delivery.zone}
                              </div>
                            </>
                          )}
                          {o.giftWrap && <div className="mt-1 text-xs font-semibold text-gold-600">Hediye paketi yapılacak</div>}
                          {o.note && <div className="mt-1 text-xs font-semibold text-forest-900">Not: {o.note}</div>}
                          {o.giftNote && <div className="mt-1 text-xs font-semibold text-gold-600">Hediye notu: {o.giftNote}</div>}
                        </td>
                        <td className="py-3 pr-3 text-right text-base font-bold">{formatTry(o.total)}</td>
                        <td className="py-3 pr-3">
                          <Badge tone={o.paymentMethod === "CASH_ON_DELIVERY" ? "gold" : "neutral"}>{PAYMENT_SHORT[o.paymentMethod]}</Badge>
                        </td>
                        <td className="py-3">
                          <Badge tone={STATUS_TONE[o.status]}>{STATUS_LABEL[o.status]}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          );
        })
      )}

      {day.excluded.length > 0 && (
        <p className="text-sm text-ink-600 print:hidden">
          Listeye alınmayan (iptal / iade): {day.excluded.map((o) => `${o.number} (${STATUS_LABEL[o.status]})`).join(", ")}
        </p>
      )}
    </>
  );
}

function Totals({ title, note, cash, card, strong }: { title: string; note: string; cash: number; card: number; strong?: boolean }) {
  return (
    <div className={`rounded-xl border p-4 ${strong ? "border-forest-900 bg-forest-900 text-cream-50" : "border-line bg-white"}`}>
      <p className="text-sm font-semibold">{title}</p>
      <p className={`text-xs ${strong ? "text-cream-100/80" : "text-ink-600"}`}>{note}</p>
      <dl className="mt-3 space-y-1 text-sm">
        <div className="flex justify-between">
          <dt>Nakit</dt>
          <dd className="font-semibold">{formatTry(cash)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Kart</dt>
          <dd className="font-semibold">{formatTry(card)}</dd>
        </div>
        <div className={`flex justify-between border-t pt-1 text-base font-bold ${strong ? "border-cream-100/30" : "border-line"}`}>
          <dt>Toplam</dt>
          <dd>{formatTry(cash + card)}</dd>
        </div>
      </dl>
    </div>
  );
}
