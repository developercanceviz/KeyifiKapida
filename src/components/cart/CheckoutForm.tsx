"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { AlertTriangle, Banknote, CalendarClock, CreditCard, FileText, Mail, MapPin, ShoppingBag, UserRound } from "lucide-react";
import { deliveryDaysAction, placeOrderAction } from "@/app/shop-actions";
import { formatTry } from "@/lib/catalog/query";
import { CONFIRM_BUTTON_TEXT, PAYMENT_LABEL, formatDeliveryWindow, type PaymentKey } from "@/lib/orders/labels";
import { DELIVERY_CITY, deliveryDistricts, matchZone, type DayOption, type PublicZone } from "@/lib/delivery/shared";
import { contractVars, renderLegal, type LegalSection } from "@/lib/legal/pages";
import type { SellerInfo } from "@/lib/settings";
import { useSite } from "@/components/layout/SiteProvider";
import { StatePanel } from "@/components/ui/StatePanel";
import { FormError, FormField, inputCls } from "@/components/account/form";
import { cn } from "@/lib/utils";
import { useCart } from "./CartProvider";
import { useQuote } from "./useQuote";
import { OrderTotals } from "./CartView";

export interface SavedAddress {
  id: string;
  title: string;
  fullName: string;
  phone: string;
  city: string;
  district: string;
  neighbourhood: string;
  line: string;
  isDefault: boolean;
}

export interface CheckoutDoc {
  slug: string;
  title: string;
  sections: LegalSection[];
}

const newKey = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;

export function CheckoutForm({
  addresses,
  customer,
  zones,
  initialDays,
  docs,
  seller,
  sellerPhone,
}: {
  addresses: SavedAddress[];
  /** null = guest checkout */
  customer: { name: string; phone: string; email: string } | null;
  zones: PublicZone[];
  initialDays: DayOption[];
  docs: CheckoutDoc[];
  seller: SellerInfo;
  sellerPhone: string;
}) {
  const site = useSite();
  const cart = useCart();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const districts = useMemo(() => deliveryDistricts(zones), [zones]);
  const inArea = (a: { city: string; district: string; neighbourhood: string }) => a.city.trim().toLocaleLowerCase("tr-TR") === "konya" && !!matchZone(zones, a.district, a.neighbourhood);
  const firstOk = addresses.find((a) => a.isDefault && inArea(a)) ?? addresses.find(inArea);
  const [addressId, setAddressId] = useState<string>(firstOk?.id ?? "new");
  const [addr, setAddr] = useState({ fullName: customer?.name ?? "", phone: customer?.phone ?? "", city: DELIVERY_CITY, district: "", neighbourhood: "", line: "" });
  const [saveAddress, setSaveAddress] = useState(true);
  const [email, setEmail] = useState("");
  const [kvkk, setKvkk] = useState(false);
  const [days, setDays] = useState(initialDays);
  const [slot, setSlot] = useState<string | null>(null);
  const methods = [
    site.orders.cash && { id: "CASH_ON_DELIVERY" as PaymentKey, label: "Kapıda nakit", text: "Teslimatta nakit ödeyin.", Icon: Banknote },
    site.orders.card && { id: "CARD_ON_DELIVERY" as PaymentKey, label: "Kapıda kart", text: "Teslimatta kredi veya banka kartıyla ödeyin.", Icon: CreditCard },
  ].filter(Boolean) as { id: PaymentKey; label: string; text: string; Icon: typeof Banknote }[];
  const [payment, setPayment] = useState<PaymentKey | null>(methods.length === 1 ? methods[0].id : null);
  const [note, setNote] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [placed, setPlaced] = useState(false);
  // One key per checkout page: a double click or retry can never create a second order.
  const idemKey = useRef<string>("");
  if (!idemKey.current) idemKey.current = newKey();

  const chosen = addressId === "new" ? addr : addresses.find((a) => a.id === addressId) ?? addr;
  const { quote, loading } = useQuote({ district: chosen.district, neighbourhood: chosen.neighbourhood });
  const district = districts.find((d) => d.district === addr.district);

  // Slots close over time and fill up: refresh every minute while the page is open.
  useEffect(() => {
    const t = setInterval(async () => {
      const r = await deliveryDaysAction();
      if (r.ok) setDays(r.data!);
    }, 60_000);
    return () => clearInterval(t);
  }, []);
  const slotOption = days.flatMap((d) => d.slots).find((s) => s.key === slot);
  useEffect(() => {
    if (slot && (!slotOption || slotOption.full)) setSlot(null);
  }, [slot, slotOption]);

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
    buyer: { name: chosen.fullName, phone: chosen.phone, email: buyerEmail },
    address: chosen.district ? [chosen.neighbourhood && `${chosen.neighbourhood} Mah.`, chosen.line.trim(), `${chosen.district} / ${chosen.city}`].filter(Boolean).join(", ") : "",
    deliveryWindow: slotOption ? formatDeliveryWindow(slotOption.date, slotOption.start, slotOption.end) : "",
    lines: (quote?.lines ?? []).map((l) => ({ name: l.name, variant: l.variant, qty: l.qty, unitPrice: l.unitPrice, lineTotal: l.lineTotal })),
    subtotal: quote?.subtotal ?? 0,
    deliveryFee: quote?.deliveryFee ?? null,
    total: quote?.total ?? 0,
    payment: payment ? PAYMENT_LABEL[payment] : "",
  });

  const blockReason = (): string | null => {
    if (problems.length) return "Sepetinizdeki bazı ürünler sipariş edilemiyor. Lütfen sepetinizi güncelleyin.";
    if (!customer && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "E-posta adresinizi girin.";
    if (!customer && !kvkk) return "KVKK aydınlatma metnini okuduğunuzu onaylayın.";
    if (!chosen.district) return "Teslimat ilçesini seçin.";
    if (quote?.outOfArea) return "Bu adres teslimat bölgemizin dışında.";
    if (!slot) return "Teslimat günü ve saatini seçin.";
    if (!payment) return "Ödeme yöntemi seçin.";
    if (quote?.minOrderShortfall != null) return `Bu bölge için en az sipariş tutarına ${formatTry(quote.minOrderShortfall)} kaldı.`;
    if (!accepted) return "Ön Bilgilendirme Formu ve Mesafeli Satış Sözleşmesi’ni onaylayın.";
    return null;
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pending) return;
    const reason = blockReason();
    if (reason) return setError(reason);
    setError(null);
    start(async () => {
      const r = await placeOrderAction({
        items: cart.items.map(({ slug, variant, qty }) => ({ slug, variant, qty })),
        ...(addressId === "new" ? { address: addr, saveAddress: !!customer && saveAddress } : { addressId }),
        payment: payment!,
        slot: slot!,
        note: note.trim() || undefined,
        contractsAccepted: accepted,
        idempotencyKey: idemKey.current,
        ...(customer ? {} : { guest: { email: email.trim(), kvkk: true as const } }),
      });
      if (!r.ok) {
        setError(r.error);
        // Slot may have filled up meanwhile.
        const d = await deliveryDaysAction();
        if (d.ok) setDays(d.data!);
        return;
      }
      setPlaced(true);
      cart.clear();
      router.push(r.data!.redirect);
    });
  };

  const setA = (k: keyof typeof addr) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setAddr((a) => ({ ...a, [k]: e.target.value, ...(k === "district" ? { neighbourhood: "" } : {}) }));

  return (
    <form onSubmit={submit} noValidate className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
      <div className="space-y-6">
        {!customer && (
          <section aria-labelledby="contact-title" className="rounded-card border border-line bg-white p-5 sm:p-6">
            <h2 id="contact-title" className="flex items-center gap-2 font-display text-2xl text-forest-900">
              <UserRound aria-hidden="true" className="h-5 w-5 text-gold-600" /> İletişim
            </h2>
            <p className="mt-2 rounded-lg bg-cream-100 px-3 py-2.5 text-sm text-ink-900">
              Üyeliğiniz var mı?{" "}
              <Link href="/giris?next=%2Fsiparis" className="font-semibold text-forest-900 underline underline-offset-4">
                Giriş yapın
              </Link>{" "}
              — adresleriniz ve siparişleriniz kayıtlı kalır. Üye olmadan da devam edebilirsiniz.
            </p>
            <div className="mt-4 grid gap-4">
              <FormField label="E-posta" hint="Sipariş onayı ve sözleşme metinleri bu adrese gönderilir.">
                {(id, d) => <input id={id} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required aria-describedby={d} className={inputCls} />}
              </FormField>
              <label className="flex items-start gap-3 text-sm">
                <input type="checkbox" checked={kvkk} onChange={(e) => setKvkk(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-forest-900" />
                <span>
                  Kişisel verilerimin siparişimin teslimi için işlenmesine ilişkin{" "}
                  <Link href="/yasal/kvkk-aydinlatma-metni" target="_blank" className="font-semibold text-forest-900 underline underline-offset-4">
                    KVKK Aydınlatma Metni
                  </Link>
                  ’ni okudum.
                </span>
              </label>
            </div>
          </section>
        )}

        <section aria-labelledby="addr-title" className="rounded-card border border-line bg-white p-5 sm:p-6">
          <h2 id="addr-title" className="flex items-center gap-2 font-display text-2xl text-forest-900">
            <MapPin aria-hidden="true" className="h-5 w-5 text-gold-600" /> Teslimat Adresi
          </h2>
          <div className="mt-2 text-sm text-ink-600">
            {site.orders.deliveryAreaNote ?? `Yalnızca ${DELIVERY_CITY} içinde aşağıdaki bölgelere teslimat yapıyoruz.`}{" "}
            <details className="inline">
              <summary className="inline cursor-pointer font-semibold text-forest-900 underline underline-offset-4">Teslimat bölgeleri</summary>
              <ul className="mt-2 space-y-1">
                {zones.map((z) => (
                  <li key={z.id}>
                    <strong>{z.name}</strong> ({z.fee === 0 ? "ücretsiz" : formatTry(z.fee)}
                    {z.minOrderAmount != null && `, en az ${formatTry(z.minOrderAmount)}`}): {z.areas.map((a) => (a.neighbourhoods.length ? `${a.district} — ${a.neighbourhoods.join(", ")}` : `${a.district} (tümü)`)).join("; ")}
                  </li>
                ))}
              </ul>
            </details>
          </div>
          {customer && addresses.length > 0 && (
            <fieldset className="mt-4 space-y-3">
              <legend className="sr-only">Adres seçin</legend>
              {addresses.map((a) => {
                const ok = inArea(a);
                return (
                  <label
                    key={a.id}
                    className={cn("flex items-start gap-3 rounded-lg border p-4", ok ? "cursor-pointer" : "cursor-not-allowed opacity-60", addressId === a.id ? "border-forest-900 bg-cream-100/60" : "border-line")}
                  >
                    <input type="radio" name="address" value={a.id} disabled={!ok} checked={addressId === a.id} onChange={() => setAddressId(a.id)} className="mt-1 h-5 w-5 accent-forest-900" />
                    <span className="min-w-0 text-sm">
                      <span className="block font-semibold text-forest-900">
                        {a.title} · {a.fullName}
                      </span>
                      <span className="block text-ink-600">
                        {a.neighbourhood}, {a.line}, {a.district} / {a.city}
                      </span>
                      <span className="block text-ink-600">{a.phone}</span>
                      {!ok && <span className="mt-1 block font-semibold text-error">Teslimat bölgemizin dışında</span>}
                    </span>
                  </label>
                );
              })}
              <label className={cn("flex cursor-pointer items-center gap-3 rounded-lg border p-4", addressId === "new" ? "border-forest-900 bg-cream-100/60" : "border-line")}>
                <input type="radio" name="address" value="new" checked={addressId === "new"} onChange={() => setAddressId("new")} className="h-5 w-5 accent-forest-900" />
                <span className="font-semibold text-forest-900">Yeni adres gir</span>
              </label>
            </fieldset>
          )}

          {addressId === "new" && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <FormField label="Alıcı ad soyad">{(id) => <input id={id} value={addr.fullName} onChange={setA("fullName")} autoComplete="name" required minLength={3} className={inputCls} />}</FormField>
              <FormField label="Cep telefonu">{(id) => <input id={id} value={addr.phone} onChange={setA("phone")} type="tel" inputMode="tel" autoComplete="tel" required placeholder="05xx xxx xx xx" className={inputCls} />}</FormField>
              <FormField label="İl">{(id) => <input id={id} value={DELIVERY_CITY} readOnly aria-readonly="true" className={`${inputCls} bg-cream-100`} />}</FormField>
              <FormField label="İlçe">
                {(id) => (
                  <select id={id} value={addr.district} onChange={setA("district")} required className={inputCls}>
                    <option value="">Seçin</option>
                    {districts.map((d) => (
                      <option key={d.district} value={d.district}>
                        {d.district}
                      </option>
                    ))}
                  </select>
                )}
              </FormField>
              <FormField label="Mahalle" className="sm:col-span-2" hint={district && !district.whole ? "Bu ilçede yalnızca listelenen mahallelere teslimat yapıyoruz." : undefined}>
                {(id, d) =>
                  district && !district.whole ? (
                    <select id={id} value={addr.neighbourhood} onChange={setA("neighbourhood")} required aria-describedby={d} className={inputCls}>
                      <option value="">Seçin</option>
                      {district.neighbourhoods.map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <>
                      <input id={id} value={addr.neighbourhood} onChange={setA("neighbourhood")} required list="kk-mahalleler" disabled={!addr.district} className={inputCls} />
                      <datalist id="kk-mahalleler">
                        {district?.neighbourhoods.map((n) => <option key={n} value={n} />)}
                      </datalist>
                    </>
                  )
                }
              </FormField>
              <FormField label="Açık adres" hint="Cadde, sokak, bina no, daire no ve varsa tarif." className="sm:col-span-2">
                {(id, d) => <textarea id={id} value={addr.line} onChange={setA("line")} autoComplete="street-address" required minLength={5} rows={3} aria-describedby={d} className={inputCls} />}
              </FormField>
              {customer && (
                <label className="flex items-center gap-3 text-sm sm:col-span-2">
                  <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} className="h-5 w-5 accent-forest-900" />
                  Bu adresi sonraki siparişlerim için kaydet
                </label>
              )}
            </div>
          )}
          {quote?.outOfArea && (
            <p role="alert" className="mt-4 flex items-start gap-2 rounded-lg bg-error/5 px-3 py-2.5 text-sm font-medium text-error">
              <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" /> Bu adres teslimat bölgemizin dışında; bu adrese sipariş verilemiyor.
            </p>
          )}
        </section>

        <section aria-labelledby="time-title" className="rounded-card border border-line bg-white p-5 sm:p-6">
          <h2 id="time-title" className="flex items-center gap-2 font-display text-2xl text-forest-900">
            <CalendarClock aria-hidden="true" className="h-5 w-5 text-gold-600" /> Teslimat Zamanı
          </h2>
          {days.length === 0 ? (
            <p className="mt-3 rounded-lg bg-cream-100 px-3 py-2.5 text-sm text-ink-900">Şu anda seçilebilecek teslimat saati yok. Lütfen daha sonra tekrar deneyin veya WhatsApp’tan yazın.</p>
          ) : (
            <div className="mt-4 space-y-4">
              {days.map((d) => (
                <fieldset key={d.date}>
                  <legend className="text-sm font-semibold text-forest-900">{d.label}</legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {d.slots.map((s) => (
                      <label
                        key={s.key}
                        className={cn(
                          "flex min-h-[44px] items-center gap-2 rounded-lg border px-3 text-sm font-semibold",
                          s.full ? "cursor-not-allowed border-line text-ink-600 line-through opacity-60" : "cursor-pointer",
                          slot === s.key ? "border-forest-900 bg-forest-900 text-cream-50" : !s.full && "border-line bg-white text-forest-900 hover:border-forest-800",
                        )}
                      >
                        <input type="radio" name="slot" value={s.key} disabled={s.full} checked={slot === s.key} onChange={() => setSlot(s.key)} className="sr-only" />
                        {s.start}–{s.end}
                        {s.full ? <span className="text-xs font-normal no-underline">(dolu)</span> : s.remaining != null && s.remaining <= 3 && <span className="text-xs font-normal">(son {s.remaining})</span>}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>
          )}
        </section>

        <section aria-labelledby="pay-title" className="rounded-card border border-line bg-white p-5 sm:p-6">
          <h2 id="pay-title" className="font-display text-2xl text-forest-900">
            Ödeme Yöntemi
          </h2>
          <p className="mt-1 text-sm text-ink-600">Ödemenizi sipariş size teslim edilirken yaparsınız. Sitede kart bilgisi alınmaz.</p>
          <fieldset className="mt-4 grid gap-3 sm:grid-cols-2">
            <legend className="sr-only">Ödeme yöntemi</legend>
            {methods.map(({ id, label, text, Icon }) => (
              <label key={id} className={cn("flex cursor-pointer items-start gap-3 rounded-lg border p-4", payment === id ? "border-forest-900 bg-cream-100/60" : "border-line")}>
                <input type="radio" name="payment" value={id} checked={payment === id} onChange={() => setPayment(id)} className="mt-1 h-5 w-5 accent-forest-900" />
                <span>
                  <span className="flex items-center gap-2 font-semibold text-forest-900">
                    <Icon aria-hidden="true" className="h-5 w-5 text-gold-600" /> {label}
                  </span>
                  <span className="mt-0.5 block text-sm text-ink-600">{text}</span>
                </span>
              </label>
            ))}
          </fieldset>
        </section>

        <section aria-labelledby="note-title" className="rounded-card border border-line bg-white p-5 sm:p-6">
          <h2 id="note-title" className="font-display text-2xl text-forest-900">
            Sipariş Notu <span className="text-base font-normal text-ink-600">(isteğe bağlı)</span>
          </h2>
          <label htmlFor="order-note" className="sr-only">
            Sipariş notu
          </label>
          <textarea id="order-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={3} placeholder="Örn. zil çalışmıyor, kapıcıya bırakılabilir…" className={`${inputCls} mt-3`} />
        </section>

        <section aria-labelledby="docs-title" className="rounded-card border border-line bg-white p-5 sm:p-6">
          <h2 id="docs-title" className="flex items-center gap-2 font-display text-2xl text-forest-900">
            <FileText aria-hidden="true" className="h-5 w-5 text-gold-600" /> Sözleşmeler
          </h2>
          <p className="mt-1 text-sm text-ink-600">Siparişinizi onaylamadan önce lütfen okuyun. Bilgileriniz metne otomatik eklenir; onayladığınız metin siparişinizle saklanır{customer || email ? " ve e-postanıza gönderilir" : ""}.</p>
          {docs.map((d, i) => (
            <details key={d.slug} open={i === 0} className="mt-4 rounded-lg border border-line">
              <summary className="cursor-pointer px-4 py-3 font-semibold text-forest-900">{d.title}</summary>
              <div tabIndex={0} aria-label={d.title} className="max-h-72 overflow-y-auto border-t border-line px-4 py-3 text-sm leading-relaxed text-ink-900">
                {renderLegal(d.sections, vars).map((s, j) => (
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
        <ul className="mt-4 divide-y divide-line">
          {cart.items.map((i) => {
            const l = quote?.lines.find((x) => x.slug === i.slug && x.variant === i.variant);
            const img = l?.image ?? i.image;
            return (
              <li key={`${i.slug}|${i.variant}`} className="flex items-center gap-3 py-3">
                <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-md bg-cream-100">{img && <Image src={img.src} alt="" fill sizes="48px" className="object-cover" />}</span>
                <span className="min-w-0 flex-1 text-sm">
                  <span className="block truncate font-semibold text-forest-900">{l?.name ?? i.name}</span>
                  <span className="text-ink-600">
                    {i.variant} × {i.qty}
                  </span>
                  {l && !l.orderable && <span className="block font-medium text-error">{l.problem}</span>}
                </span>
                <span className="shrink-0 text-sm font-semibold">{l?.lineTotal != null ? formatTry(l.lineTotal) : ""}</span>
              </li>
            );
          })}
        </ul>
        <OrderTotals quote={quote} loading={loading} />
        {slotOption && (
          <p className="mt-3 flex items-start gap-2 text-sm text-forest-900">
            <CalendarClock aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-gold-600" />
            {formatDeliveryWindow(slotOption.date, slotOption.start, slotOption.end)}
          </p>
        )}
        {payment && (
          <p className="mt-1 text-sm text-ink-600">
            Ödeme: {PAYMENT_LABEL[payment]}
            {quote?.deliveryFee != null && <> — teslimatta {formatTry(quote.total)} ödeyeceksiniz.</>}
          </p>
        )}
        {!customer && email && (
          <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-600">
            <Mail aria-hidden="true" className="h-4 w-4" /> {email}
          </p>
        )}

        <label className="mt-5 flex items-start gap-3 text-sm">
          <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-forest-900" />
          <span>
            {docs.map((d, i) => (
              <span key={d.slug}>
                {i > 0 && (i === docs.length - 1 ? " ve " : ", ")}
                <Link href={`/yasal/${d.slug}`} target="_blank" className="font-semibold text-forest-900 underline underline-offset-4">
                  {d.title}
                </Link>
              </span>
            ))}
            ’ni okudum, onaylıyorum.
          </span>
        </label>

        <div className="mt-4">
          <FormError>{error ?? undefined}</FormError>
        </div>
        <button type="submit" disabled={pending || loading || !quote} aria-busy={pending} className="btn-gold mt-4 w-full min-h-[56px] text-[16px] font-bold leading-tight">
          {pending ? "Sipariş gönderiliyor…" : CONFIRM_BUTTON_TEXT}
        </button>
        <p className="mt-3 text-center text-xs text-ink-600">Bu düğmeye bastığınızda siparişiniz kesinleşir ve teslimatta ödeme yükümlülüğü doğar.</p>
        {problems.length > 0 && (
          <Link href="/sepet" className="mt-3 block text-center text-sm font-semibold text-forest-900 underline underline-offset-4">
            Sepete dön
          </Link>
        )}
      </aside>
    </form>
  );
}
