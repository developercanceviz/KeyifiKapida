"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronRight, Gift, Home, LayoutGrid, Search, ShoppingBasket, User } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import { useCartTotal } from "@/components/shop/CartBar";
import { formatTry } from "@/lib/catalog/query";
import { useSite } from "./SiteProvider";
import type { CategoryIcon } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

export interface NavCategory {
  slug: string;
  name: string;
  icon: CategoryIcon;
}

/** "₺1.249" — short total for the round basket button. */
const short = (n: number) => `₺${Math.round(n).toLocaleString("tr-TR")}`;

/** Listing pages show a "Sepete git" bar above the tab bar once the basket has something in it. */
const LISTING = ["/kategori", "/urunler", "/firsatlar", "/cok-satanlar", "/taze-kavrulmus", "/arama", "/favorilerim", "/hediye"];

/**
 * Phones: quick-shopping tab bar fixed to the bottom — Ana Sayfa, Ara, the round
 * gold basket (with the total), Hesabım, Hediye. Hidden on the product page, the
 * basket and checkout (they have their own bottom buttons).
 */
export function BottomNav() {
  const pathname = usePathname();
  const site = useSite();
  const cart = useCart();
  const total = useCartTotal();
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => setSignedIn(/(?:^|;\s*)kk_cs=1/.test(document.cookie)), [pathname]);

  if (pathname.startsWith("/urun/") || pathname.startsWith("/siparis") || (pathname === "/sepet" && cart.count > 0)) return null;

  const ordering = site.orders.enabled;
  const is = (p: string) => (p === "/" ? pathname === "/" : pathname === p || pathname.startsWith(`${p}/`));
  const goBar = ordering && cart.count > 0 && total > 0 && LISTING.some((p) => is(p));
  const tab = "relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 pt-1 text-[12px] font-semibold leading-none";
  const on = "text-forest-900 after:absolute after:bottom-1 after:h-[3px] after:w-8 after:rounded-full after:bg-gold-400";
  const off = "text-ink-600";

  return (
    <>
      {/* keeps the footer's last lines above the bar */}
      <div aria-hidden="true" className={cn("md:hidden", goBar ? "h-[calc(122px+env(safe-area-inset-bottom))]" : "h-[calc(66px+env(safe-area-inset-bottom))]")} />
      <div className="fixed inset-x-0 bottom-0 z-40 md:hidden">
        {goBar && (
          <Link href="/sepet" className="flex h-[52px] items-center justify-between bg-forest-950 px-4 text-cream-50">
            <span className="flex items-center gap-1 text-[16px] font-bold">
              Sepete git <ChevronRight aria-hidden="true" className="h-4 w-4 text-gold-400" />
            </span>
            <span className="font-display text-[19px] font-bold tabular-nums text-gold-400">{formatTry(total)}</span>
          </Link>
        )}
        <nav aria-label="Hızlı menü" className="relative border-t border-line bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_20px_rgba(15,42,34,.08)]">
          <div className="flex h-[66px] items-stretch">
            <Link href="/" aria-current={is("/") ? "page" : undefined} className={cn(tab, is("/") ? on : off)}>
              <Home aria-hidden="true" className="h-6 w-6" />
              Ana Sayfa
            </Link>
            <Link href="/arama" aria-current={is("/arama") ? "page" : undefined} className={cn(tab, is("/arama") ? on : off)}>
              <Search aria-hidden="true" className="h-6 w-6" />
              Ara
            </Link>
            <span className="relative flex flex-1 justify-center">
              {ordering ? (
                <Link
                  href="/sepet"
                  aria-label={cart.count ? `Sepet, ${cart.count} ürün${total > 0 ? `, ${short(total)}` : ""}` : "Sepet"}
                  className="absolute -top-6 flex h-[72px] w-[72px] flex-col items-center justify-center rounded-full border-4 border-white bg-gold-400 text-forest-950 shadow-lift"
                >
                  <ShoppingBasket aria-hidden="true" className="h-6 w-6" />
                  <span className="mt-0.5 max-w-[60px] truncate font-display text-[14px] font-bold leading-none tabular-nums">{cart.count > 0 && total > 0 ? short(total) : "Sepet"}</span>
                </Link>
              ) : (
                <Link href="/urunler" aria-label="Tüm ürünler" className="absolute -top-6 flex h-[72px] w-[72px] flex-col items-center justify-center rounded-full border-4 border-white bg-gold-400 text-forest-950 shadow-lift">
                  <LayoutGrid aria-hidden="true" className="h-6 w-6" />
                  <span className="mt-0.5 text-[12px] font-bold leading-none">Ürünler</span>
                </Link>
              )}
            </span>
            <Link
              href={signedIn ? "/hesabim" : "/giris"}
              aria-current={is("/hesabim") || is("/giris") ? "page" : undefined}
              className={cn(tab, is("/hesabim") || is("/giris") || is("/kayit") ? on : off)}
            >
              <User aria-hidden="true" className="h-6 w-6" />
              {signedIn ? "Hesabım" : "Giriş"}
            </Link>
            <Link href="/hediye" aria-current={is("/hediye") ? "page" : undefined} className={cn(tab, is("/hediye") ? on : off)}>
              <Gift aria-hidden="true" className="h-6 w-6" />
              Hediye
            </Link>
          </div>
        </nav>
      </div>
    </>
  );
}
