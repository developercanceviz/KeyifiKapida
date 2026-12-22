"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronRight, Gift, Home, LayoutGrid, ShoppingBag, Tag, User } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import { useCartDrawer } from "@/components/shop/CartDrawer";
import { useCartTotal } from "@/components/shop/CartBar";
import { SidePanel } from "@/components/shop/SidePanel";
import { categoryIcons } from "@/components/ui/primitives";
import { useSite } from "./SiteProvider";
import type { CategoryIcon } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

export interface NavCategory {
  slug: string;
  name: string;
  icon: CategoryIcon;
}

/** "₺1.249" — short total for the tab label. */
const short = (n: number) => `₺${Math.round(n).toLocaleString("tr-TR")}`;

/**
 * Phones: app-style tab bar fixed to the bottom — Ana Sayfa, Kategoriler, Hediye, Sepet, Hesabım.
 * Hidden on the product page (it has its own "Sepete Ekle" bar) and at checkout.
 */
export function BottomNav({ categories }: { categories: NavCategory[] }) {
  const pathname = usePathname();
  const site = useSite();
  const cart = useCart();
  const total = useCartTotal();
  const drawer = useCartDrawer();
  const [catsOpen, setCatsOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => setSignedIn(/(?:^|;\s*)kk_cs=1/.test(document.cookie)), [pathname]);
  useEffect(() => setCatsOpen(false), [pathname]);

  if (pathname.startsWith("/urun/") || pathname.startsWith("/siparis")) return null;

  const ordering = site.orders.enabled;
  const is = (p: string) => (p === "/" ? pathname === "/" : pathname === p || pathname.startsWith(`${p}/`));
  const catActive = catsOpen || is("/urunler") || is("/kategori");
  const tab = "relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 pt-1.5 text-[11px] font-semibold leading-none";
  const on = "text-forest-900 before:absolute before:inset-x-3 before:top-0 before:h-[3px] before:rounded-b-full before:bg-gold-400";
  const off = "text-ink-600";

  return (
    <>
      {/* keeps the footer's last lines above the bar */}
      <div aria-hidden="true" className="h-[calc(62px+env(safe-area-inset-bottom))] md:hidden" />
      <nav
        aria-label="Hızlı menü"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_20px_rgba(7,31,26,.08)] backdrop-blur md:hidden"
      >
        <div className="flex h-[62px] items-stretch">
          <Link href="/" aria-current={is("/") ? "page" : undefined} className={cn(tab, is("/") ? on : off)}>
            <Home aria-hidden="true" className="h-6 w-6" />
            Ana Sayfa
          </Link>
          <button type="button" onClick={() => setCatsOpen(true)} aria-haspopup="dialog" aria-expanded={catsOpen} className={cn(tab, catActive ? on : off)}>
            <LayoutGrid aria-hidden="true" className="h-6 w-6" />
            Kategoriler
          </button>
          <Link href="/hediye" aria-current={is("/hediye") ? "page" : undefined} className={cn(tab, is("/hediye") ? on : off)}>
            <Gift aria-hidden="true" className="h-6 w-6" />
            Hediye
          </Link>
          {ordering ? (
            <button
              type="button"
              onClick={() => drawer.setOpen(true)}
              aria-label={cart.count ? `Sepet, ${cart.count} ürün${total > 0 ? `, ${short(total)}` : ""}` : "Sepet"}
              className={cn(tab, is("/sepet") || drawer.open ? on : off)}
            >
              <span className="relative">
                <ShoppingBag aria-hidden="true" className={cn("h-6 w-6", cart.count > 0 && "text-forest-900")} />
                {cart.count > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-gold-400 px-1 text-[10.5px] font-bold text-forest-950">
                    {cart.count > 99 ? "99+" : cart.count}
                  </span>
                )}
              </span>
              <span className={cn("max-w-full truncate tabular-nums", cart.count > 0 && total > 0 && "font-bold text-forest-900")}>{cart.count > 0 && total > 0 ? short(total) : "Sepet"}</span>
            </button>
          ) : (
            <Link href="/kampanyalar" aria-current={is("/kampanyalar") ? "page" : undefined} className={cn(tab, is("/kampanyalar") ? on : off)}>
              <Tag aria-hidden="true" className="h-6 w-6" />
              Kampanyalar
            </Link>
          )}
          <Link
            href={signedIn ? "/hesabim" : "/giris"}
            aria-current={is("/hesabim") || is("/giris") ? "page" : undefined}
            className={cn(tab, is("/hesabim") || is("/giris") || is("/kayit") ? on : off)}
          >
            <User aria-hidden="true" className="h-6 w-6" />
            {signedIn ? "Hesabım" : "Giriş"}
          </Link>
        </div>
      </nav>

      <SidePanel open={catsOpen} onClose={() => setCatsOpen(false)} label="Kategoriler">
        <h2 className="pr-12 font-display text-[28px] text-forest-900">Kategoriler</h2>
        <ul className="mt-4 divide-y divide-line rounded-card border border-line bg-white">
          {[{ slug: "", name: "Tüm ürünler", icon: null as CategoryIcon | null }, ...categories].map((c) => {
            const Icon = c.icon ? categoryIcons[c.icon] : LayoutGrid;
            const href = c.slug ? `/kategori/${c.slug}` : "/urunler";
            return (
              <li key={href}>
                <Link href={href} onClick={() => setCatsOpen(false)} className="flex min-h-[56px] items-center gap-3 px-4 font-semibold text-forest-900 hover:bg-cream-100">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-cream-100">
                    <Icon aria-hidden="true" className="h-5 w-5 text-gold-600" />
                  </span>
                  <span className="flex-1">{c.name}</span>
                  <ChevronRight aria-hidden="true" className="h-5 w-5 text-ink-600" />
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Link href="/hediye" onClick={() => setCatsOpen(false)} className="btn-secondary">
            <Gift aria-hidden="true" className="h-4 w-4" /> Hediye
          </Link>
          <Link href="/kampanyalar" onClick={() => setCatsOpen(false)} className="btn-secondary">
            <Tag aria-hidden="true" className="h-4 w-4" /> Kampanyalar
          </Link>
        </div>
      </SidePanel>
    </>
  );
}
