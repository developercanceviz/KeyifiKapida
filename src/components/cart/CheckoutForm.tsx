"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Banknote, CreditCard, MapPin, ShoppingBag } from "lucide-react";
import { placeOrderAction } from "@/app/shop-actions";
import { formatTry } from "@/lib/catalog/query";
import type { PaymentKey } from "@/lib/orders/labels";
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

export function CheckoutForm({ addresses, customer, hasTerms }: { addresses: SavedAddress[]; customer: { name: string; phone: string }; hasTerms: boolean }) {
  const site = useSite();
  const cart = useCart();
  const router = useRouter();
  const { quote, loading } = useQuote();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [addressId, setAddressId] = useState<string>(addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id ?? "new");
  const [addr, setAddr] = useState({ fullName: customer.name, phone: customer.phone, city: "Konya", district: "", neighbourhood: "", line: "" });
  const [saveAddress, setSaveAddress] = useState(true);
  const methods = [
    site.orders.cash && { id: "CASH_ON_DELIVERY" as PaymentKey, label: "Kapıda nakit", text: "Teslimatta nakit ödeyin.", Icon: Banknote },
    site.orders.card && { id: "CARD_ON_DELIVERY" as PaymentKey, label: "Kapıda kart", text: "Teslimatta kredi veya banka kartıyla ödeyin.", Icon: CreditCard },
  ].filter(Boolean) as { id: PaymentKey; label: string; text: string; Icon: typeof Banknote }[];
  const [payment, setPayment] = useState<PaymentKey | null>(methods.length === 1 ? methods[0].id : null);
  const [note, setNote] = useState("");
  const [terms, setTerms] = useState(false);
  const [placed, setPlaced] = useState(false);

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

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!payment) return setError("Lütfen bir ödeme yöntemi seçin.");
    if (hasTerms && !terms) return setError("Siparişi tamamlamak için satış koşullarını onaylayın.");
    start(async () => {
      const r = await placeOrderAction({
        items: cart.items.map(({ slug, variant, qty }) => ({ slug, variant, qty })),
        ...(addressId === "new" ? { address: addr, saveAddress } : { addressId }),
        payment,
        note: note.trim() || undefined,
        termsAccepted: terms,
      });
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setPlaced(true);
      cart.clear();
      router.push(`/hesabim/siparisler/${r.data!.seq}?yeni=1`);
    });
  };

  const setA = (k: keyof typeof addr) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setAddr((a) => ({ ...a, [k]: e.target.value }));

  return (
    <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-6">
        <section aria-labelledby="addr-title" className="rounded-card border border-line bg-white p-5 sm:p-6">
          <h2 id="addr-title" className="flex items-center gap-2 font-display text-2xl text-forest-900">
            <MapPin aria-hidden="true" className="h-5 w-5 text-gold-600" /> Teslimat Adresi
          </h2>
          {site.orders.deliveryAreaNote && <p className="mt-2 text-sm text-ink-600">{site.orders.deliveryAreaNote}</p>}
          <fieldset className="mt-4 space-y-3">
            <legend className="sr-only">Adres seçin</legend>
            {addresses.map((a) => (
              <label key={a.id} className={cn("flex cursor-pointer items-start gap-3 rounded-lg border p-4", addressId === a.id ? "border-forest-900 bg-cream-100/60" : "border-line")}>
                <input type="radio" name="address" value={a.id} checked={addressId === a.id} onChange={() => setAddressId(a.id)} className="mt-1 h-5 w-5 accent-forest-900" />
                <span className="min-w-0 text-sm">
                  <span className="block font-semibold text-forest-900">
                    {a.title} · {a.fullName}
                  </span>
                  <span className="block text-ink-600">
                    {a.neighbourhood}, {a.line}, {a.district} / {a.city}
                  </span>
                  <span className="block text-ink-600">{a.phone}</span>
                </span>
              </label>
            ))}
            <label className={cn("flex cursor-pointer items-center gap-3 rounded-lg border p-4", addressId === "new" ? "border-forest-900 bg-cream-100/60" : "border-line")}>
              <input type="radio" name="address" value="new" checked={addressId === "new"} onChange={() => setAddressId("new")} className="h-5 w-5 accent-forest-900" />
              <span className="font-semibold text-forest-900">{addresses.length ? "Yeni adres gir" : "Adres bilgileri"}</span>
            </label>
          </fieldset>

          {addressId === "new" && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <FormField label="Alıcı ad soyad">{(id) => <input id={id} value={addr.fullName} onChange={setA("fullName")} autoComplete="name" required minLength={3} className={inputCls} />}</FormField>
              <FormField label="Telefon">{(id) => <input id={id} value={addr.phone} onChange={setA("phone")} type="tel" inputMode="tel" autoComplete="tel" required className={inputCls} />}</FormField>
              <FormField label="İl">{(id) => <input id={id} value={addr.city} onChange={setA("city")} autoComplete="address-level1" required className={inputCls} />}</FormField>
              <FormField label="İlçe">{(id) => <input id={id} value={addr.district} onChange={setA("district")} autoComplete="address-level2" required className={inputCls} />}</FormField>
              <FormField label="Mahalle" className="sm:col-span-2">
                {(id) => <input id={id} value={addr.neighbourhood} onChange={setA("neighbourhood")} required className={inputCls} />}
              </FormField>
              <FormField label="Açık adres" hint="Cadde, sokak, bina no, daire no ve varsa tarif." className="sm:col-span-2">
                {(id, d) => <textarea id={id} value={addr.line} onChange={setA("line")} autoComplete="street-address" required minLength={5} rows={3} aria-describedby={d} className={inputCls} />}
              </FormField>
              <label className="flex items-center gap-3 text-sm sm:col-span-2">
                <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} className="h-5 w-5 accent-forest-900" />
                Bu adresi sonraki siparişlerim için kaydet
              </label>
            </div>
          )}
        </section>

        <section aria-labelledby="pay-title" className="rounded-card border border-line bg-white p-5 sm:p-6">
          <h2 id="pay-title" className="font-display text-2xl text-forest-900">
            Ödeme Yöntemi
          </h2>
          <p className="mt-1 text-sm text-ink-600">Ödemenizi sipariş size teslim edilirken yaparsınız. Online ödeme alınmaz.</p>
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
          <textarea id="order-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={3} placeholder="Örn. teslimat saati tercihi, zil çalışmıyor…" className={`${inputCls} mt-3`} />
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
                <span className="shrink-0 text-sm font-semibold">{l?.lineTotal != null ? formatTry(l.lineTotal) : l?.orderable ? "Teyit" : ""}</span>
              </li>
            );
          })}
        </ul>
        <OrderTotals quote={quote} loading={loading} />

        {hasTerms && (
          <label className="mt-5 flex items-start gap-3 text-sm">
            <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-forest-900" />
            <span>
              <Link href="/satis-kosullari" target="_blank" className="font-semibold text-forest-900 underline underline-offset-4">
                Satış ve teslimat koşullarını
              </Link>{" "}
              okudum, kabul ediyorum.
            </span>
          </label>
        )}

        <div className="mt-4">
          <FormError>{error ?? (problems.length ? "Sepetinizdeki bazı ürünler artık sipariş edilemiyor. Lütfen sepetinizi güncelleyin." : quote?.minOrderShortfall != null ? `En az sipariş tutarına ${formatTry(quote.minOrderShortfall)} kaldı.` : undefined)}</FormError>
        </div>
        <button type="submit" disabled={pending || loading || !quote || problems.length > 0 || quote.minOrderShortfall != null} className="btn-gold mt-4 w-full min-h-[52px] text-[17px] font-bold">
          {pending ? "Sipariş gönderiliyor…" : "Siparişi Onayla"}
        </button>
        <p className="mt-3 text-center text-xs text-ink-600">Siparişiniz mağazamız tarafından onaylandığında hazırlanır. Durumu “Hesabım” sayfasından takip edebilirsiniz.</p>
        {problems.length > 0 && (
          <Link href="/sepet" className="mt-3 block text-center text-sm font-semibold text-forest-900 underline underline-offset-4">
            Sepete dön
          </Link>
        )}
      </aside>
    </form>
  );
}
