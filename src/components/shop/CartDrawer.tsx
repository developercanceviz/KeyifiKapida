"use client";

import Image from "next/image";
import Link from "next/link";
import { createContext, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ChevronRight, MapPin, ShoppingBag, Store } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import { useQuote } from "@/components/cart/useQuote";
import { useSite } from "@/components/layout/SiteProvider";
import { formatTry } from "@/lib/catalog/query";
import { GENERIC_MESSAGE, whatsappUrl } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import { SidePanel } from "./SidePanel";
import { addressText, useDelivery } from "./DeliveryProvider";

const Ctx = createContext<{ open: boolean; setOpen: (v: boolean) => void }>({ open: false, setOpen: () => {} });
export const useCartDrawer = () => useContext(Ctx);

export function CartDrawerProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);
  return (
    <Ctx.Provider value={{ open, setOpen }}>
      {children}
      <SidePanel open={open} onClose={() => setOpen(false)} label="Sepetim">
        <CartContents />
      </SidePanel>
    </Ctx.Provider>
  );
}

const tl0 = (n: number) => formatTry(n).replace(/,00$/, "");

/** Cart lines, address, delivery fee and the "Siparişe geç" button — in the drawer and on /sepet. */
export function CartContents({ page = false }: { page?: boolean }) {
  const site = useSite();
  const cart = useCart();
  const delivery = useDelivery();
  const router = useRouter();
  const drawer = useCartDrawer();
  // The picker is its own panel: close the drawer first so it is not hidden behind it.
  const pickAddress = (then?: () => void) => {
    drawer.setOpen(false);
    delivery.openPicker(then);
  };
  const a = delivery.address;
  const { quote, loading } = useQuote(a ? { district: a.district, neighbourhood: a.neighbourhood } : null);
  const Title = page ? "h2" : "h2";

  if (!site.orders.enabled) {
    return (
      <>
        <Title className="pr-12 font-display text-[28px] text-forest-900">Sepetim</Title>
        <p className="my-4">Online sipariş şu anda kapalı. Siparişleriniz için WhatsApp üzerinden bize yazabilirsiniz.</p>
        <a href={whatsappUrl(site.whatsappNumber, GENERIC_MESSAGE)} target="_blank" rel="noopener noreferrer" className="btn-gold w-full min-h-[50px]">
          WhatsApp’tan yaz
        </a>
      </>
    );
  }
  if (cart.ready && !cart.items.length) {
    return (
      <>
        <Title className="pr-12 font-display text-[28px] text-forest-900">Sepetim</Title>
        <p className="my-4 flex items-center gap-2 text-ink-600">
          <ShoppingBag aria-hidden="true" className="h-5 w-5" /> Sepetiniz boş.
        </p>
        <Link href="/urunler" className="btn-gold w-full min-h-[50px]">
          Ürünlere bak
        </Link>
      </>
    );
  }

  const zone = delivery.zone;
  const sub = quote?.subtotal ?? 0;
  const problems = quote?.lines.filter((l) => !l.orderable) ?? [];
  const canOrder = !!quote && !loading && !!a && !!zone && !quote.outOfArea && quote.minOrderShortfall == null && problems.length === 0;

  let warn: React.ReactNode = null;
  if (!a) warn = <p className="my-2.5 rounded-lg bg-gold-200/50 px-3 py-2.5 text-sm">Teslimat ücretini görmek için adresinizi seçin.</p>;
  else if (!zone)
    warn = (
      <p className="my-2.5 rounded-lg bg-error/5 px-3 py-2.5 text-sm font-medium text-error">
        {a.neighbourhood} mahallesine henüz teslimat yapmıyoruz. Başka bir adres seçebilir veya WhatsApp’tan sorabilirsiniz.
      </p>
    );
  else if (quote?.minOrderShortfall != null)
    warn = (
      <p className="my-2.5 rounded-lg bg-gold-200/50 px-3 py-2.5 text-sm">
        Bu mahallede en düşük sipariş {tl0(quote.minOrderAmount!)}. {formatTry(quote.minOrderShortfall)} daha ekleyin.
      </p>
    );
  else if (quote && zone.freeDeliveryThreshold != null)
    warn =
      quote.deliveryFee === 0 ? (
        <p className="my-2.5 rounded-lg bg-success/10 px-3 py-2.5 text-sm text-success">Teslimat ücretsiz.</p>
      ) : (
        <>
          <div aria-hidden="true" className="mb-1 mt-2 h-2.5 overflow-hidden rounded-full bg-cream-100">
            <i className="block h-full bg-success" style={{ width: `${Math.min(100, (sub / zone.freeDeliveryThreshold) * 100)}%` }} />
          </div>
          <p className="text-sm">{formatTry(zone.freeDeliveryThreshold - sub)} daha ekleyin, teslimat ücretsiz olsun.</p>
        </>
      );

  return (
    <>
      <Title className="pr-12 font-display text-[28px] text-forest-900">Sepetim</Title>
      <ul>
        {cart.items.map((i) => {
          const l = quote?.lines.find((x) => x.slug === i.slug && x.variant === i.variant);
          const img = l?.image ?? i.image;
          return (
            <li key={`${i.slug}|${i.variant}`} className="flex items-center gap-3 border-b border-line py-3">
              <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-cream-100">{img && <Image src={img.src} alt="" fill sizes="64px" className="object-cover" />}</span>
              <div className="min-w-0 flex-1">
                <Link href={`/urun/${i.slug}`} className="font-bold text-forest-900 hover:underline">
                  {l?.name ?? i.name}
                </Link>
                <small className="block text-[13px] text-ink-600">{i.variant}</small>
                {l && !l.orderable ? <span className="text-sm font-medium text-error">{l.problem}</span> : <span>{l?.lineTotal != null ? formatTry(l.lineTotal) : i.price != null ? formatTry(i.price * i.qty) : ""}</span>}
              </div>
              <Stepper qty={i.qty} name={l?.name ?? i.name} onSet={(n) => (n < 1 ? cart.remove(i.slug, i.variant) : cart.setQty(i.slug, i.variant, n))} />
            </li>
          );
        })}
      </ul>
      <button type="button" onClick={() => pickAddress(page ? undefined : () => drawer.setOpen(true))} className="flex w-full items-center gap-3 border-b border-line py-3 text-left">
        <MapPin aria-hidden="true" className="h-5 w-5 shrink-0 text-forest-800" />
        <span className="min-w-0 flex-1">
          <b className="block text-forest-900">{a ? `${a.title} · ${a.neighbourhood} Mah.` : "Teslimat adresi seçin"}</b>
          <small className="block truncate text-[13px] text-ink-600">{a ? addressText(a) : "Konumunuzla veya elle"}</small>
        </span>
        <small className="text-[13px] text-ink-600">Değiştir</small>
      </button>
      {warn}
      <div className="mt-1 text-[15px]">
        <div className="flex justify-between gap-3 py-1">
          <span>Ürünler</span>
          <span>{quote ? formatTry(quote.subtotal) : "…"}</span>
        </div>
        <div className="flex justify-between gap-3 py-1">
          <span>Teslimat{zone ? ` (${a!.neighbourhood})` : ""}</span>
          <span>{!a ? "Adres seçin" : !zone ? "—" : quote?.deliveryFee == null ? "…" : quote.deliveryFee === 0 ? "Ücretsiz" : formatTry(quote.deliveryFee)}</span>
        </div>
        <div className="mt-1.5 flex justify-between gap-3 border-t border-line pt-2.5 text-[19px]">
          <span>Kapıda ödenecek</span>
          <span>{quote ? formatTry(quote.total) : "…"}</span>
        </div>
      </div>
      {canOrder ? (
        <Link href="/siparis" className="btn-gold mt-3 w-full min-h-[50px]">
          Siparişe geç
        </Link>
      ) : !a ? (
        // No address yet: keep the button active and ask for the address first.
        <button type="button" onClick={() => pickAddress(() => router.push("/siparis"))} className="btn-gold mt-3 w-full min-h-[50px]">
          <MapPin aria-hidden="true" className="h-5 w-5" />
          Adres seçip siparişe geç
        </button>
      ) : (
        <button type="button" disabled className={cn("btn mt-3 w-full min-h-[50px] bg-line text-ink-600 opacity-100")}>
          {loading || !quote
            ? "Hesaplanıyor…"
            : !zone || quote.outOfArea
              ? "Teslimat bölgesi dışında"
              : quote.minOrderShortfall != null
                ? `${formatTry(quote.minOrderShortfall)} daha ekleyin`
                : problems.length
                  ? "Sepetteki ürünleri kontrol edin"
                  : "Siparişe geç"}
        </button>
      )}
      {site.orders.pickup.enabled && problems.length === 0 && (
        <Link href="/siparis?teslim=magaza" className="mt-2 flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-line text-sm font-semibold text-forest-900 hover:border-forest-800">
          <Store aria-hidden="true" className="h-4 w-4 text-gold-600" /> Mağazadan teslim al, teslimat ücreti ödeme
        </Link>
      )}
      <p className="mt-1.5 text-center text-[13px] text-ink-600">Üye olmadan da sipariş verebilirsiniz.</p>
    </>
  );
}

export function Stepper({ qty, name, onSet, dark = false }: { qty: number; name: string; onSet: (n: number) => void; dark?: boolean }) {
  return (
    <div className={cn("flex shrink-0 items-center rounded-lg", dark ? "bg-forest-900 text-white shadow" : "border border-line bg-white")}>
      <button type="button" onClick={() => onSet(qty - 1)} aria-label={`${name} azalt`} className="h-11 w-11 text-lg">
        −
      </button>
      <span className="min-w-6 text-center font-bold">{qty}</span>
      <button type="button" onClick={() => onSet(Math.min(99, qty + 1))} aria-label={`${name} artır`} className="h-11 w-11 text-lg">
        +
      </button>
    </div>
  );
}

/** Mobile: "2 ürün · ₺449,80   Sepete git ›" above the bottom bar. */
export function CartBar() {
  const cart = useCart();
  const site = useSite();
  const { setOpen } = useCartDrawer();
  if (!site.orders.enabled || !cart.ready || !cart.count) return null;
  const sum = cart.items.reduce((t, i) => t + (i.price ?? 0) * i.qty, 0);
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="fixed bottom-[72px] left-3 right-3 z-[24] flex min-h-[54px] items-center justify-between rounded-card bg-forest-950 px-4 font-bold text-white shadow-card md:hidden"
    >
      <span>
        {cart.count} ürün · {formatTry(sum)}
      </span>
      <b className="flex items-center text-gold-400">
        Sepete git <ChevronRight aria-hidden="true" className="h-4 w-4" />
      </b>
    </button>
  );
}
