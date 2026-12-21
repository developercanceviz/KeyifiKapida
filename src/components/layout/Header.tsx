"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Home, LayoutGrid, MapPin, ShoppingBag, User } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import { useFavorites } from "@/components/favorites/FavoritesProvider";
import { SearchBox } from "@/components/search/SearchBox";
import { useCartDrawer } from "@/components/shop/CartDrawer";
import { useDelivery } from "@/components/shop/DeliveryProvider";
import { formatTry } from "@/lib/catalog/query";
import { cn } from "@/lib/utils";
import { BrandLogo } from "./BrandLogo";
import { useSite } from "./SiteProvider";

const tl0 = (n: number) => formatTry(n).replace(/,00$/, "");

function useSignedIn() {
  const pathname = usePathname();
  const [signedIn, setSignedIn] = useState(false);
  // Pages are static: read the non-secret hint cookie after mount.
  useEffect(() => setSignedIn(/(?:^|;\s*)kk_cs=1/.test(document.cookie)), [pathname]);
  return signedIn;
}

export function Header({
  categories,
  logo,
}: {
  categories: { slug: string; name: string }[];
  logo: { src: string; width: number; height: number } | null;
}) {
  const site = useSite();
  const pathname = usePathname();
  const cart = useCart();
  const fav = useFavorites();
  const drawer = useCartDrawer();
  const d = useDelivery();
  const signedIn = useSignedIn();
  const a = d.address;
  const ordering = site.orders.enabled;

  const eta = (() => {
    const f = d.firstSlot;
    if (!f || !d.earliest) return null;
    const [h, m] = f.start.split(":").map(Number);
    const today = d.days?.[0]?.date === f.date && d.earliest.startsWith("Bugün");
    if (today) {
      const close = `${String(Math.max(0, h - 1)).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
      return (
        <span>
          <b className="text-gold-400">{close}</b>’e kadar sipariş verin, bugün <b className="text-gold-400">{f.start}–{f.end}</b> kapınızda
        </span>
      );
    }
    return (
      <span>
        İlk teslimat: <b className="text-gold-400">{d.earliest}</b>
      </span>
    );
  })();

  const active = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const tabs = [{ href: "/urunler", label: "Tüm ürünler" }, ...categories.map((c) => ({ href: `/kategori/${c.slug}`, label: c.name })), { href: "/kampanyalar", label: "Kampanyalar" }];

  const iconBtn = "relative flex min-h-[44px] flex-col items-center justify-center px-2 text-[13px] font-semibold text-white";
  const badge = (n: number) =>
    n > 0 && (
      <i aria-hidden="true" className="absolute -top-0.5 right-0.5 min-w-5 rounded-[10px] bg-gold-400 px-1 text-center text-xs font-extrabold not-italic leading-5 text-forest-950">
        {n > 99 ? "99+" : n}
      </i>
    );

  return (
    <>
      <a href="#icerik" className="sr-only z-[60] rounded bg-gold-200 px-4 py-2 font-semibold text-forest-950 focus:not-sr-only focus:absolute focus:left-4 focus:top-2">
        İçeriğe geç
      </a>
      <div className="bg-forest-950 text-sm text-[#dfe8e3]">
        <div className="container-site flex flex-wrap justify-center gap-x-[22px] gap-y-1 py-2 text-center text-[13px] sm:text-sm">
          {ordering && eta}
          <span className={ordering && eta ? "hidden sm:inline" : undefined}>
            Kapıda <b className="text-gold-400">nakit veya kartla</b> ödeme
          </span>
          {site.google && (
            <a href={site.google.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
              Google’da <b className="text-gold-400">{site.google.rating.toLocaleString("tr-TR", { minimumFractionDigits: 1 })} ★</b>
            </a>
          )}
        </div>
      </div>
      <header className="on-dark sticky top-0 z-40 bg-forest-900 text-white shadow-[0_2px_10px_#0003]">
        <div className="container-site grid grid-cols-[auto_minmax(0,1fr)_auto] md:grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-3.5 py-3 lg:grid-cols-[auto_minmax(0,1fr)_auto_auto]">
          <div className="col-start-1 row-start-1 min-w-0">
            <BrandLogo logo={logo} />
          </div>
          <div className="col-span-full row-start-2 lg:col-span-1 lg:col-start-2 lg:row-start-1">
            <SearchBox large placeholder="Fıstık, lokum, kahve ara" />
          </div>
          {ordering ? (
            <button
              type="button"
              onClick={() => d.openPicker()}
              className="col-start-3 row-start-1 flex min-h-[44px] min-w-0 max-w-[min(178px,46vw)] items-center gap-2 justify-self-end rounded-xl bg-forest-800 px-2.5 py-1 text-left sm:max-w-[260px] lg:col-start-3"
            >
              <MapPin aria-hidden="true" className="h-5 w-5 shrink-0" />
              <span className="min-w-0">
                <strong className="block truncate text-sm">{a ? `${a.title} · ${a.neighbourhood}${a.street ? ", " + a.street : ""}` : "Teslimat adresi seçin"}</strong>
                <small className="block truncate text-xs text-[#c9d6cf] sm:text-[13px]">
                  {a
                    ? d.zone
                      ? `Teslimat ${d.zone.fee === 0 ? "ücretsiz" : tl0(d.zone.fee)}${d.earliest ? ` · ${d.earliest}` : ""}`
                      : "Teslimat yok"
                    : "Konumunuzla saniyeler içinde"}
                </small>
              </span>
            </button>
          ) : (
            <span />
          )}
          <nav aria-label="Hesap ve sepet" className="col-start-4 row-start-1 hidden gap-1 md:flex">
            <Link href={signedIn ? "/hesabim" : "/giris"} className={iconBtn}>
              <User aria-hidden="true" className="h-[22px] w-[22px]" />
              {signedIn ? "Hesabım" : "Giriş / Üye ol"}
            </Link>
            <Link href="/favorilerim" className={iconBtn} aria-label={fav.count ? `Favoriler, ${fav.count} ürün` : "Favoriler"}>
              <Heart aria-hidden="true" className="h-[22px] w-[22px]" />
              Favoriler
              {badge(fav.count)}
            </Link>
            <button type="button" onClick={() => drawer.setOpen(true)} className={iconBtn} aria-label={cart.count ? `Sepet, ${cart.count} ürün` : "Sepet"}>
              <ShoppingBag aria-hidden="true" className="h-[22px] w-[22px]" />
              Sepet
              {badge(cart.count)}
            </button>
          </nav>
        </div>
        <nav aria-label="Kategoriler" className="border-t border-white/10">
          <div className="container-site flex gap-1.5 overflow-x-auto py-1.5 [scrollbar-width:none]">
            {tabs.map((t) => (
              <Link
                key={t.href}
                href={t.href}
                aria-current={active(t.href) ? "page" : undefined}
                className={cn(
                  "flex min-h-[44px] flex-none items-center rounded-full px-3.5 text-[15px] font-semibold text-[#e9efe9] hover:bg-gold-400 hover:text-forest-950",
                  active(t.href) && "bg-gold-400 text-forest-950",
                )}
              >
                {t.label}
              </Link>
            ))}
          </div>
        </nav>
      </header>
    </>
  );
}

/** Phones: Ana sayfa / Ürünler / Sepet / Hesabım bar at the bottom of the screen. */
export function BottomNav() {
  const cart = useCart();
  const drawer = useCartDrawer();
  const signedIn = useSignedIn();
  const pathname = usePathname();
  const item = (on: boolean) => cn("flex flex-col items-center pb-2 pt-1.5 text-[13px] font-semibold", on ? "text-forest-900" : "text-ink-600");
  return (
    <nav aria-label="Alt menü" className="fixed inset-x-0 bottom-0 z-[25] grid grid-cols-4 border-t border-line bg-white md:hidden">
      <Link href="/" className={item(pathname === "/")}>
        <Home aria-hidden="true" className="h-[22px] w-[22px]" />
        Ana sayfa
      </Link>
      <Link href="/urunler" className={item(pathname.startsWith("/urunler") || pathname.startsWith("/kategori"))}>
        <LayoutGrid aria-hidden="true" className="h-[22px] w-[22px]" />
        Ürünler
      </Link>
      <button type="button" onClick={() => drawer.setOpen(true)} className={item(false)}>
        <ShoppingBag aria-hidden="true" className="h-[22px] w-[22px]" />
        Sepet{cart.count ? ` (${cart.count})` : ""}
      </button>
      <Link href={signedIn ? "/hesabim" : "/giris"} className={item(pathname.startsWith("/hesabim") || pathname === "/giris")}>
        <User aria-hidden="true" className="h-[22px] w-[22px]" />
        Hesabım
      </Link>
    </nav>
  );
}
