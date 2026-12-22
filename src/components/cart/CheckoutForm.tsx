"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Banknote, CalendarClock, CreditCard, FileText, Gift, MapPin, ShoppingBag, UserRound } from "lucide-react";
import { deliveryDaysAction, placeOrderAction } from "@/app/shop-actions";
import { formatTry } from "@/lib/catalog/query";
import { CONFIRM_BUTTON_TEXT, PAYMENT_LABEL, formatDeliveryWindow, type PaymentKey } from "@/lib/orders/labels";
import { DELIVERY_CITY, type DayOption } from "@/lib/delivery/shared";
import { contractVars, renderLegal, type LegalSection } from "@/lib/legal/pages";
import type { SellerInfo } from "@/lib/settings";
import { useSite } from "@/components/layout/SiteProvider";
import { StatePanel } from "@/components/ui/StatePanel";
import { FormError, inputCls } from "@/components/account/form";
import { addressText, relativeDay, useDelivery } from "@/components/shop/DeliveryProvider";
import { cn } from "@/lib/utils";
import { useCart } from "./CartProvider";
import { useQuote } from "./useQuote";

export interface CheckoutDoc {
  slug: string;
  title: string;
  sections: LegalSection[];
}

const newKey = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;

const field = `${inputCls} mt-1.5 font-normal`;
const box = "rounded-card border border-line bg-white p-5 sm:p-6";
const h2 = "mb-4 flex items-center gap-2 font-display text-2xl text-forest-900";
const icon = "h-5 w-5 text-gold-600";
const chipOn = "border-forest-900 bg-forest-900 text-cream-50";
const chipOff = "border-line bg-white text-forest-900 hover:border-forest-800";
const tl = (n: number) => formatTry(n);

/** Theme checkout: Nereye / Ne zaman / Size nasıl ulaşalım / Kapıda nasıl ödeyeceksiniz. Members and guests. */
export function CheckoutForm({
  customer,
  initialDays,
  docs,
  seller,
  sellerPhone,
}: {
  /** null = guest checkout */
  customer: { name: string; phone: string; email: string } | null;
  initialDays: DayOption[];
  docs: CheckoutDoc[];
  seller: SellerInfo;
  sellerPhone: string;
}) {
  const site = useSite();
  const cart = useCart();
  const d = useDelivery();
  const router = useRouter();
  const a = d.address;
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [days, setDays] = useState(initialDays);
  const [day, setDay] = useState(initialDays.find((x) => x.slots.some((s) => !s.full))?.date ?? initialDays[0]?.date ?? "");
  const [slot, setSlot] = useState<string | null>(null);
  const [name, setName] = useState(customer?.name ?? "");
  const [phone, setPhone] = useState(customer?.phone ?? "");
  const [email, setEmail] = useState("");
  const [kvkk, setKvkk] = useState(false);
  const [note, setNote] = useState("");
  const [gift, setGift] = useState(false);
  const [giftNote, setGiftNote] = useState("");
  const methods = [site.orders.cash && ("CASH_ON_DELIVERY" as PaymentKey), site.orders.card && ("CARD_ON_DELIVERY" as PaymentKey)].filter(Boolean) as PaymentKey[];
  const [payment, setPayment] = useState<PaymentKey | null>(methods[0] ?? null);
  const [accepted, setAccepted] = useState(false);
  const [placed, setPlaced] = useState(false);
  // One key per checkout page: a double click or retry can never create a second order.
  const idemKey = useRef<string>("");
  if (!idemKey.current) idemKey.current = newKey();

  // Fill name/phone from the chosen address the first time (account addresses carry them).
  useEffect(() => {
    if (a?.fullName && !name) setName(a.fullName);
    if (a?.phone && !phone) setPhone(a.phone);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a?.key]);

  const { quote, loading } = useQuote({ district: a?.district ?? "", neighbourhood: a?.neighbourhood ?? "" });

  // Slots close over time and fill up: refresh every minute while the page is open.
  useEffect(() => {
    const t = setInterval(async () => {
      const r = await deliveryDaysAction();
      if (r.ok) setDays(r.data!);
    }, 60_000);
    return () => clearInterval(t);
  }, []);
  const slotOption = days.flatMap((x) => x.slots).find((s) => s.key === slot);
  useEffect(() => {
    if (slot && (!slotOption || slotOption.full)) setSlot(null);
  }, [slot, slotOption]);
  const dayOption = days.find((x) => x.date === day) ?? days[0];

  if (!site.orders.enabled) {
    return <StatePanel icon={ShoppingBag} title="Online sipariş şu anda kapalı" text="Siparişleriniz için WhatsApp üzerinden bize yazabilirsiniz." />;
  }
  if (cart.ready && cart.items.length === 0 && !placed) {
    return (
      <StatePanel icon={ShoppingBag} title="Sepetiniz boş" text="Sipariş vermek için önce sepetinize ürün ekleyin.">
        <Link href="/urunler" className="btn-primary">
          Ürünleri Keşfet
        </Link>
      </StatePanel>
    );
  }

  const problems = quote?.lines.filter((l) => !l.orderable) ?? [];
  const buyerEmail = customer?.email ?? email.trim();
  const vars = contractVars({
    seller,
    sellerPhone,
    buyer: { name, phone, email: buyerEmail },
    address: a ? `${addressText(a)}, ${a.district} / ${DELIVERY_CITY}` : "",
    deliveryWindow: slotOption ? formatDeliveryWindow(slotOption.date, slotOption.start, slotOption.end) : "",
    lines: (quote?.lines ?? []).map((l) => ({ name: l.name, variant: l.variant, qty: l.qty, unitPrice: l.unitPrice, lineTotal: l.lineTotal })),
    subtotal: quote?.subtotal ?? 0,
    deliveryFee: quote?.deliveryFee ?? null,
    total: quote?.total ?? 0,
    payment: payment ? PAYMENT_LABEL[payment] : "",
  });

  const blockReason = (): string | null => {
    if (problems.length) return "Sepetinizdeki bazı ürünler sipariş edilemiyor. Lütfen sepetinizi güncelleyin.";
    if (!a) return "Teslimat adresinizi seçin.";
    if (d.noService || quote?.outOfArea) return "Bu mahalleye henüz teslimat yapmıyoruz.";
    if (quote?.minOrderShortfall != null) return `Bu mahalle için en az sipariş tutarına ${tl(quote.minOrderShortfall)} kaldı.`;
    if (!slot) return "Teslimat günü ve saatini seçin.";
    if (name.trim().length < 3) return "Adınızı ve soyadınızı yazın.";
    if (phone.replace(/\D/g, "").length < 10) return "Cep telefonunuzu yazın.";
    if (!customer && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "E-posta adresinizi girin.";
    if (!customer && !kvkk) return "KVKK aydınlatma metnini okuduğunuzu onaylayın.";
    if (!payment) return "Ödeme yöntemi seçin.";
    if (!accepted) return "Ön Bilgilendirme Formu ve Mesafeli Satış Sözleşmesi’ni onaylayın.";
    return null;
  };
  const reason = blockReason();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pending) return;
    if (reason) return setError(reason);
    setError(null);
    const notes = note.trim();
    start(async () => {
      const r = await placeOrderAction({
        items: cart.items.map(({ slug, variant, qty }) => ({ slug, variant, qty })),
        address: {
          fullName: name.trim(),
          phone: phone.trim(),
          city: DELIVERY_CITY,
          district: a!.district,
          neighbourhood: a!.neighbourhood,
          street: a!.street || undefined,
          buildingNo: a!.buildingNo || undefined,
          floor: a!.floor || undefined,
          flat: a!.flat || undefined,
          directions: a!.directions || undefined,
          line: a!.street ? undefined : a!.line,
        },
        addressTitle: a!.title,
        // Members keep addresses chosen on this device; account addresses are already saved.
        saveAddress: !!customer && !a!.id,
        payment: payment!,
        slot: slot!,
        note: notes || undefined,
        giftNote: gift && giftNote.trim() ? giftNote.trim() : undefined,
        contractsAccepted: accepted,
        idempotencyKey: idemKey.current,
        ...(customer ? {} : { guest: { email: email.trim(), kvkk: true as const } }),
      });
      if (!r.ok) {
        setError(r.error);
        // Slot may have filled up meanwhile.
        const x = await deliveryDaysAction();
        if (x.ok) setDays(x.data!);
        return;
      }
      setPlaced(true);
      cart.clear();
      router.push(r.data!.redirect);
    });
  };

  return (
    <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
      <div className="space-y-6">
        {!customer && (
          <p className="rounded-lg bg-cream-100 px-3 py-2.5 text-sm text-ink-900">
            Üyeliğiniz var mı?{" "}
            <Link href="/giris?next=%2Fsiparis" className="font-bold text-forest-900 underline underline-offset-4">
              Giriş yapın
            </Link>
            . Üye olmadan da sipariş verebilirsiniz.
          </p>
        )}

        <section aria-labelledby="where" className={box}>
          <h2 id="where" className={h2}>
            <MapPin aria-hidden="true" className={icon} /> Teslimat Adresi
          </h2>
          {a ? (
            <div className="flex items-start justify-between gap-3 rounded-lg border border-forest-900 bg-cream-100/60 p-4">
              <div className="min-w-0 [overflow-wrap:anywhere]">
                <b className="block font-semibold text-forest-900">
                  {a.title} · {addressText(a)}
                </b>
                <small className="block text-sm text-ink-600">
                  {a.district} / {DELIVERY_CITY}
                  {a.directions && ` · ${a.directions}`}
                </small>
                {d.zone && (
                  <small className="mt-0.5 block text-sm text-success">
                    Teslimat {d.zone.fee === 0 ? "ücretsiz" : tl(d.zone.fee)}
                    {d.zone.freeDeliveryThreshold != null && `, ${tl(d.zone.freeDeliveryThreshold)} üzeri ücretsiz`}
                  </small>
                )}
                {d.noService && <small className="mt-0.5 block text-sm font-semibold text-error">Bu mahalleye henüz teslimat yok.</small>}
              </div>
              <button type="button" onClick={() => d.openPicker()} className="btn-secondary shrink-0">
                Değiştir
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => d.openPicker()} className="btn-primary w-full">
              Teslimat adresi seçin
            </button>
          )}
        </section>

        <section aria-labelledby="when" className={box}>
          <h2 id="when" className={h2}>
            <CalendarClock aria-hidden="true" className={icon} /> Teslimat Zamanı
          </h2>
          {days.length === 0 ? (
            <p className="rounded-lg bg-cream-100 px-3 py-2.5 text-sm text-ink-900">Şu anda seçilebilecek teslimat saati yok. Lütfen daha sonra tekrar deneyin veya WhatsApp’tan yazın.</p>
          ) : (
            <>
              <div role="radiogroup" aria-label="Gün" className="flex gap-2 overflow-x-auto pb-1">
                {days.map((x) => (
                  <button
                    key={x.date}
                    type="button"
                    role="radio"
                    aria-checked={x.date === dayOption?.date}
                    onClick={() => setDay(x.date)}
                    className={cn(
                      "min-h-[52px] min-w-[84px] flex-none rounded-lg border px-3 text-sm font-semibold leading-tight",
                      x.date === dayOption?.date ? chipOn : chipOff,
                    )}
                  >
                    {relativeDay(x.date)}
                    <small className={cn("block text-xs font-medium", x.date === dayOption?.date ? "text-cream-100" : "text-ink-600")}>
                      {new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${x.date}T12:00:00Z`))}
                    </small>
                  </button>
                ))}
              </div>
              <div role="radiogroup" aria-label="Saat aralığı" className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {dayOption?.slots.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    role="radio"
                    aria-checked={slot === s.key}
                    disabled={s.full}
                    onClick={() => setSlot(s.key)}
                    className={cn(
                      "min-h-[48px] rounded-lg border px-2 text-sm font-semibold",
                      s.full ? "cursor-not-allowed border-line text-ink-600 line-through opacity-60" : slot === s.key ? chipOn : chipOff,
                    )}
                  >
                    {s.start}–{s.end}
                    {s.full ? <small className="block text-xs font-medium">Dolu</small> : s.remaining != null && s.remaining <= 3 && <small className="block text-xs font-medium">Son {s.remaining}</small>}
                  </button>
                ))}
                {dayOption && dayOption.slots.length === 0 && <p className="col-span-full text-[15px] text-ink-600">Bu gün için saat kalmadı.</p>}
              </div>
            </>
          )}
        </section>

        <section aria-labelledby="who" className={box}>
          <h2 id="who" className={h2}>
            <UserRound aria-hidden="true" className={icon} /> İletişim Bilgileri
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-semibold text-ink-900">
              Ad soyad
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required className={field} />
            </label>
            <label className="text-sm font-semibold text-ink-900">
              Cep telefonu
              <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="tel" placeholder="05xx xxx xx xx" required className={field} />
            </label>
            {!customer && (
              <label className="text-sm font-semibold text-ink-900 sm:col-span-2">
                E-posta <span className="font-normal text-ink-600">(sipariş onayı ve sözleşmeler gönderilir)</span>
                <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" required className={field} />
              </label>
            )}
            <label className="text-sm font-semibold text-ink-900 sm:col-span-2">
              Kuryeye not <span className="font-normal text-ink-600">(isteğe bağlı)</span>
              <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Örn. zil çalışmıyor, arayın" className={field} />
            </label>
            <label className="flex min-h-[44px] items-center gap-3 text-sm sm:col-span-2">
              <input type="checkbox" checked={gift} onChange={(e) => setGift(e.target.checked)} className="h-5 w-5 accent-forest-900" />
              <Gift aria-hidden="true" className="h-4 w-4 text-gold-600" /> Bu bir hediye, pakete not ekleyin
            </label>
            {gift && (
              <label className="text-sm font-semibold text-ink-900 sm:col-span-2">
                Hediye notu
                <textarea value={giftNote} onChange={(e) => setGiftNote(e.target.value)} maxLength={200} rows={2} className={field} />
              </label>
            )}
            {!customer && (
              <label className="flex items-start gap-2.5 text-sm sm:col-span-2">
                <input type="checkbox" checked={kvkk} onChange={(e) => setKvkk(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-forest-900" />
                <span>
                  Kişisel verilerimin siparişimin teslimi için işlenmesine ilişkin{" "}
                  <Link href="/yasal/kvkk-aydinlatma-metni" target="_blank" className="font-semibold underline underline-offset-4">
                    KVKK Aydınlatma Metni
                  </Link>
                  ’ni okudum.
                </span>
              </label>
            )}
          </div>
        </section>

        <section aria-labelledby="pay" className={box}>
          <h2 id="pay" className={h2}>
            Ödeme Yöntemi
          </h2>
          <div role="radiogroup" aria-label="Ödeme yöntemi" className="grid gap-3 sm:grid-cols-2">
            {methods.map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={payment === m}
                onClick={() => setPayment(m)}
                className={cn("flex min-h-[56px] items-center gap-2 rounded-lg border p-4 text-left font-semibold text-forest-900", payment === m ? "border-forest-900 bg-cream-100/60 ring-1 ring-forest-900" : "border-line")}
              >
                {m === "CASH_ON_DELIVERY" ? <Banknote aria-hidden="true" className={icon} /> : <CreditCard aria-hidden="true" className={icon} />}
                {m === "CASH_ON_DELIVERY" ? "Kapıda nakit" : "Kapıda kart"}
              </button>
            ))}
          </div>
          <p className="mt-3 text-sm text-ink-600">Ödemenizi sipariş size teslim edilirken yaparsınız. Sitede kart bilgisi alınmaz.</p>
        </section>

        <section aria-labelledby="docs" className={box}>
          <h2 id="docs" className={h2}>
            <FileText aria-hidden="true" className={icon} /> Sözleşmeler
          </h2>
          <p className="text-sm text-ink-600">Bilgileriniz metne otomatik eklenir; onayladığınız metin siparişinizle saklanır.</p>
          {docs.map((doc) => (
            <details key={doc.slug} className="mt-4 rounded-lg border border-line">
              <summary className="cursor-pointer px-4 py-3 font-semibold text-forest-900">{doc.title}</summary>
              <div tabIndex={0} aria-label={doc.title} className="max-h-72 overflow-y-auto border-t border-line px-4 py-3 text-sm leading-relaxed text-ink-900">
                {renderLegal(doc.sections, vars).map((s, j) => (
                  <div key={j} className="mb-3">
                    {s.heading && <h3 className="font-semibold text-forest-900">{s.heading}</h3>}
                    {s.body.map((p, k) => (
                      <p key={k} className="mt-1 whitespace-pre-line">
                        {p}
                      </p>
                    ))}
                  </div>
                ))}
              </div>
            </details>
          ))}
        </section>
      </div>

      <aside aria-label="Sipariş özeti" className="h-fit rounded-card border border-line bg-white p-5 lg:sticky lg:top-28">
        <h2 className="font-display text-2xl text-forest-900">Siparişiniz</h2>
        <ul className="mt-4 space-y-2 text-sm">
          {cart.items.map((i) => {
            const l = quote?.lines.find((x) => x.slug === i.slug && x.variant === i.variant);
            return (
              <li key={`${i.slug}|${i.variant}`} className="flex justify-between gap-3">
                <span className="min-w-0">
                  {i.qty} × {l?.name ?? i.name} <span className="text-ink-600">{i.variant}</span>
                  {l && !l.orderable && <span className="block text-sm font-medium text-error">{l.problem}</span>}
                </span>
                <span className="shrink-0">{l?.lineTotal != null ? tl(l.lineTotal) : ""}</span>
              </li>
            );
          })}
        </ul>
        <dl className="mt-4 space-y-2 border-t border-line pt-3 text-[15px]">
          <div className="flex justify-between">
            <dt className="text-ink-600">Ara toplam</dt>
            <dd>{quote ? tl(quote.subtotal) : loading ? "…" : "—"}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink-600">Teslimat{a ? ` (${a.neighbourhood})` : ""}</dt>
            <dd>{!quote || quote.deliveryFee == null ? "—" : quote.deliveryFee === 0 ? <span className="text-success">Ücretsiz</span> : tl(quote.deliveryFee)}</dd>
          </div>
          <div className="flex justify-between border-t border-line pt-3 text-lg font-bold text-forest-900">
            <dt>Ödenecek toplam</dt>
            <dd>{quote ? tl(quote.total) : "—"}</dd>
          </div>
        </dl>
        {slotOption && <p className="mt-2 text-sm text-ink-900">Teslimat: {formatDeliveryWindow(slotOption.date, slotOption.start, slotOption.end)}</p>}
        {payment && <p className="text-sm text-ink-600">Ödeme: {PAYMENT_LABEL[payment]}</p>}

        <label className="mt-5 flex items-start gap-3 text-sm">
          <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-forest-900" />
          <span>
            {docs.map((doc, i) => (
              <span key={doc.slug}>
                {i > 0 && (i === docs.length - 1 ? " ve " : ", ")}
                <Link href={`/yasal/${doc.slug}`} target="_blank" className="font-semibold text-forest-900 underline underline-offset-4">
                  {doc.title}
                </Link>
              </span>
            ))}
            ’ni okudum, onaylıyorum.
          </span>
        </label>
        <div className="mt-3">
          <FormError>{error ?? undefined}</FormError>
        </div>
        <button
          type="submit"
          disabled={pending || loading || !quote}
          aria-busy={pending}
          className="btn-gold mt-4 w-full min-h-[56px] text-[16px] font-bold leading-tight"
        >
          {pending ? "Sipariş gönderiliyor…" : CONFIRM_BUTTON_TEXT}
        </button>
        {reason && !error && <p className="mt-2 text-center text-sm text-ink-600">{reason}</p>}
        <p className="mt-3 text-center text-xs text-ink-600">Bu düğmeye bastığınızda siparişiniz kesinleşir ve teslimatta ödeme yükümlülüğü doğar.</p>
      </aside>
    </form>
  );
}
