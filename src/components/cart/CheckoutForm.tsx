"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { ShoppingBag } from "lucide-react";
import { deliveryDaysAction, placeOrderAction } from "@/app/shop-actions";
import { formatTry } from "@/lib/catalog/query";
import { CONFIRM_BUTTON_TEXT, PAYMENT_LABEL, formatDeliveryWindow, type PaymentKey } from "@/lib/orders/labels";
import { DELIVERY_CITY, type DayOption } from "@/lib/delivery/shared";
import { contractVars, renderLegal, type LegalSection } from "@/lib/legal/pages";
import type { SellerInfo } from "@/lib/settings";
import { useSite } from "@/components/layout/SiteProvider";
import { StatePanel } from "@/components/ui/StatePanel";
import { FormError } from "@/components/account/form";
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

const field = "mt-1 block h-[50px] w-full rounded-xl border border-[#cfc6b0] bg-white px-3 text-base font-normal outline-none focus:border-forest-900 focus:ring-2 focus:ring-forest-900/20";
const box = "rounded-2xl border border-[#e6dcc4] bg-white p-4 sm:p-5";
const h2 = "mb-3 font-display text-[22px] font-bold text-forest-900";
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
    <form onSubmit={submit} noValidate className="mx-auto grid max-w-[1000px] gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-4">
        {!customer && (
          <p className="rounded-xl bg-cream-100 px-4 py-3 text-[15px]">
            Üyeliğiniz var mı?{" "}
            <Link href="/giris?next=%2Fsiparis" className="font-bold text-forest-900 underline underline-offset-4">
              Giriş yapın
            </Link>
            . Üye olmadan da sipariş verebilirsiniz.
          </p>
        )}

        <section aria-labelledby="where" className={box}>
          <h2 id="where" className={h2}>
            Nereye gelelim?
          </h2>
          {a ? (
            <div className="flex items-start justify-between gap-3 rounded-xl bg-cream-50 p-3.5">
              <div className="min-w-0">
                <b className="block">
                  {a.title} · {addressText(a)}
                </b>
                <small className="block text-sm text-ink-600">
                  {a.district} / {DELIVERY_CITY}
                  {a.directions && ` · ${a.directions}`}
                </small>
                {d.zone && (
                  <small className="mt-0.5 block text-sm text-[#1f7a4d]">
                    Teslimat {d.zone.fee === 0 ? "ücretsiz" : tl(d.zone.fee)}
                    {d.zone.freeDeliveryThreshold != null && `, ${tl(d.zone.freeDeliveryThreshold)} üzeri ücretsiz`}
                  </small>
                )}
                {d.noService && <small className="mt-0.5 block text-sm font-semibold text-error">Bu mahalleye henüz teslimat yok.</small>}
              </div>
              <button type="button" onClick={() => d.openPicker()} className="min-h-[44px] shrink-0 rounded-[10px] border border-forest-900 px-3 font-bold text-forest-900">
                Değiştir
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => d.openPicker()} className="btn-gold min-h-[50px] w-full font-extrabold">
              Teslimat adresi seçin
            </button>
          )}
        </section>

        <section aria-labelledby="when" className={box}>
          <h2 id="when" className={h2}>
            Ne zaman gelelim?
          </h2>
          {days.length === 0 ? (
            <p className="rounded-xl bg-cream-100 px-3 py-2.5 text-[15px]">Şu anda seçilebilecek teslimat saati yok. Lütfen daha sonra tekrar deneyin veya WhatsApp’tan yazın.</p>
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
                      "min-h-[54px] min-w-[84px] flex-none rounded-xl border px-3 text-[15px] font-bold leading-tight",
                      x.date === dayOption?.date ? "border-forest-950 bg-forest-950 text-white" : "border-[#e6dcc4] bg-white",
                    )}
                  >
                    {relativeDay(x.date)}
                    <small className={cn("block text-xs font-medium", x.date === dayOption?.date ? "text-[#d5dfd9]" : "text-ink-600")}>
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
                      "min-h-[50px] rounded-xl border px-2 text-[15px] font-bold",
                      s.full ? "cursor-not-allowed border-dashed border-[#e6dcc4] text-ink-600 opacity-60" : slot === s.key ? "border-forest-950 bg-forest-950 text-white" : "border-[#e6dcc4] bg-white",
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
            Size nasıl ulaşalım?
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-semibold">
              Ad soyad
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required className={field} />
            </label>
            <label className="text-sm font-semibold">
              Cep telefonu
              <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="tel" placeholder="05xx xxx xx xx" required className={field} />
            </label>
            {!customer && (
              <label className="text-sm font-semibold sm:col-span-2">
                E-posta <span className="font-normal text-ink-600">(sipariş onayı ve sözleşmeler gönderilir)</span>
                <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" required className={field} />
              </label>
            )}
            <label className="text-sm font-semibold sm:col-span-2">
              Kuryeye not <span className="font-normal text-ink-600">(isteğe bağlı)</span>
              <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Örn. zil çalışmıyor, arayın" className={field} />
            </label>
            <label className="flex min-h-[44px] items-center gap-2.5 text-[15px] sm:col-span-2">
              <input type="checkbox" checked={gift} onChange={(e) => setGift(e.target.checked)} className="h-5 w-5 accent-forest-900" />
              Bu bir hediye, pakete not ekleyin
            </label>
            {gift && (
              <label className="text-sm font-semibold sm:col-span-2">
                Hediye notu
                <textarea value={giftNote} onChange={(e) => setGiftNote(e.target.value)} maxLength={200} rows={2} className={cn(field, "h-auto py-2.5")} />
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
            Kapıda nasıl ödeyeceksiniz?
          </h2>
          <div role="radiogroup" aria-label="Ödeme yöntemi" className="grid grid-cols-2 gap-2">
            {methods.map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={payment === m}
                onClick={() => setPayment(m)}
                className={cn("min-h-[54px] rounded-xl border px-3 text-[15px] font-bold", payment === m ? "border-forest-950 bg-forest-950 text-white" : "border-[#e6dcc4] bg-white")}
              >
                {m === "CASH_ON_DELIVERY" ? "Nakit" : "Kredi / banka kartı"}
              </button>
            ))}
          </div>
          <p className="mt-2 text-sm text-ink-600">Ödemeyi ürünler kapınıza geldiğinde yaparsınız. Sitede kart bilgisi istenmez.</p>
        </section>

        <section aria-labelledby="docs" className={box}>
          <h2 id="docs" className={h2}>
            Sözleşmeler
          </h2>
          <p className="text-sm text-ink-600">Bilgileriniz metne otomatik eklenir; onayladığınız metin siparişinizle saklanır.</p>
          {docs.map((doc) => (
            <details key={doc.slug} className="mt-3 rounded-xl border border-[#e6dcc4]">
              <summary className="min-h-[44px] cursor-pointer px-4 py-3 font-semibold">{doc.title}</summary>
              <div tabIndex={0} aria-label={doc.title} className="max-h-72 overflow-y-auto border-t border-[#e6dcc4] px-4 py-3 text-sm leading-relaxed">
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

      <aside aria-label="Sipariş özeti" className={cn(box, "h-fit lg:sticky lg:top-44")}>
        <h2 className={h2}>Siparişiniz</h2>
        <ul className="space-y-1.5 text-[15px]">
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
        <dl className="mt-3 space-y-1.5 border-t border-[#e6dcc4] pt-3 text-[15px]">
          <div className="flex justify-between">
            <dt>Ürünler</dt>
            <dd>{quote ? tl(quote.subtotal) : loading ? "…" : "—"}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Teslimat{a ? ` (${a.neighbourhood})` : ""}</dt>
            <dd>{!quote || quote.deliveryFee == null ? "—" : quote.deliveryFee === 0 ? <span className="text-[#1f7a4d]">Ücretsiz</span> : tl(quote.deliveryFee)}</dd>
          </div>
          <div className="flex justify-between border-t border-[#e6dcc4] pt-2 text-lg font-extrabold">
            <dt>Kapıda ödenecek</dt>
            <dd>{quote ? tl(quote.total) : "—"}</dd>
          </div>
        </dl>
        {slotOption && <p className="mt-2 text-sm text-ink-900">Teslimat: {formatDeliveryWindow(slotOption.date, slotOption.start, slotOption.end)}</p>}
        {payment && <p className="text-sm text-ink-600">Ödeme: {PAYMENT_LABEL[payment]}</p>}

        <label className="mt-4 flex items-start gap-2.5 text-sm">
          <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-forest-900" />
          <span>
            {docs.map((doc, i) => (
              <span key={doc.slug}>
                {i > 0 && (i === docs.length - 1 ? " ve " : ", ")}
                <Link href={`/yasal/${doc.slug}`} target="_blank" className="font-semibold underline underline-offset-4">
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
          className={cn("btn-gold mt-3 w-full min-h-[58px] text-[16px] font-extrabold leading-tight", reason && "opacity-70")}
        >
          {pending ? "Sipariş gönderiliyor…" : CONFIRM_BUTTON_TEXT}
        </button>
        {reason && !error && <p className="mt-2 text-center text-sm text-ink-600">{reason}</p>}
        <p className="mt-2 text-center text-xs text-ink-600">Bu düğmeye bastığınızda siparişiniz kesinleşir ve teslimatta ödeme yükümlülüğü doğar.</p>
      </aside>
    </form>
  );
}
