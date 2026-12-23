"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, ChevronDown, ChevronRight, Heart, Instagram, MapPin, Menu, ShoppingBasket, User, X } from "lucide-react";
import { useFavorites } from "@/components/favorites/FavoritesProvider";
import { useCart } from "@/components/cart/CartProvider";
import { useCartDrawer } from "@/components/shop/CartDrawer";
import { useCartTotal } from "@/components/shop/CartBar";
import { useDelivery } from "@/components/shop/DeliveryProvider";
import { formatTry } from "@/lib/catalog/query";
import { BrandLogo } from "./BrandLogo";
import { SearchBox } from "@/components/search/SearchBox";
import { useDialog } from "@/components/ui/useDialog";
import { useSite } from "./SiteProvider";
import { GENERIC_MESSAGE, whatsappUrl } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";

export function Header({
  categories,
  logo,
  tagline,
}: {
  categories: { slug: string; name: string }[];
  logo: { src: string; width: number; height: number } | null;
  tagline: string;
}) {
  const site = useSite();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useDialog(menuOpen, () => setMenuOpen(false));
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const cart = useCart();
  const drawer = useCartDrawer();
  const fav = useFavorites();
  const cartTotal = useCartTotal();
  const d = useDelivery();
  const a = d.address;
  const ordering = site.orders.enabled;
  // Pages are static: read the non-secret hint cookie after mount to label the account link.
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => setSignedIn(/(?:^|;\s*)kk_cs=1/.test(document.cookie)), [pathname]);
  // Phones: the header slides away while scrolling down and returns on scroll up (no layout shift).
  const [compact, setCompact] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 8) return;
      // Keep it visible while someone is typing in the search box.
      if (headerRef.current?.contains(document.activeElement) && document.activeElement?.tagName === "INPUT") return;
      setCompact(y > 140 && y > last);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const tabs = [{ href: "/urunler", label: "Tüm ürünler" }, ...categories.map((c) => ({ href: `/kategori/${c.slug}`, label: c.name })), { href: "/firsatlar", label: "Fırsatlar" }, { href: "/hediye", label: "Hediye" }];
  const where = a ? `${a.neighbourhood}, ${a.district}` : null;
  const slot = ordering && d.earliest ? d.earliest : null;
  const deskBtn = "relative flex min-h-[44px] items-center gap-2 rounded-full bg-white/10 px-4 text-[14px] font-semibold text-cream-50 hover:bg-white/15";

  return (
    <header
      ref={headerRef}
      className={cn(
        "on-dark sticky top-0 z-40 bg-forest-950 text-cream-50 transition-transform duration-300 motion-reduce:transition-none",
        compact && !menuOpen && "max-md:-translate-y-full",
      )}
      onFocusCapture={() => setCompact(false)}
    >
      <a
        href="#icerik"
        className="sr-only z-50 rounded bg-gold-200 px-4 py-2 font-semibold text-forest-950 focus:not-sr-only focus:absolute focus:left-4 focus:top-2"
      >
        İçeriğe geç
      </a>

      <div className="container-site flex flex-wrap items-center gap-x-3 gap-y-2.5 pb-3 pt-2.5 md:flex-nowrap md:gap-4 md:py-3">
        {/* Logo */}
        <BrandLogo logo={logo} tagline={tagline} className="min-w-0 flex-1 md:flex-none" />

        {/* Address + delivery slot: a white pill on phones, a dark pill on desktop */}
        {ordering && (
          <button
            type="button"
            onClick={() => d.openPicker()}
            aria-label={where ? `Teslimat adresi: ${where}${slot ? `, ilk teslimat ${slot}` : ""}. Değiştir` : "Teslimat adresi seçin"}
            className="order-last flex h-12 w-full min-w-0 items-center gap-2 rounded-xl bg-white pl-3 pr-1.5 text-left text-ink-900 md:order-none md:h-11 md:w-auto md:max-w-[440px] md:rounded-full md:bg-white/10 md:text-cream-50 md:hover:bg-white/15"
          >
            <MapPin aria-hidden="true" className="h-5 w-5 shrink-0 text-forest-900 md:text-gold-400" />
            <span className="min-w-0 flex-1 truncate text-[15px] font-bold md:flex-none md:font-semibold">
              {where ? (
                <>
                  <span className="hidden min-[430px]:inline md:hidden">Teslimat: </span>
                  {where}
                </>
              ) : (
                "Teslimat adresi seçin"
              )}
            </span>
            <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-ink-600 md:text-cream-50/70" />
            {slot && (
              <>
                <span aria-hidden="true" className="mx-0.5 h-6 w-px shrink-0 bg-line md:hidden" />
                <span className="flex h-9 shrink-0 items-center gap-1 rounded-lg bg-gold-400 px-2 text-[13.5px] font-bold tabular-nums text-forest-950 min-[400px]:gap-1.5 min-[400px]:px-2.5 min-[400px]:text-[14px] md:h-8 md:rounded-full">
                  <CalendarDays aria-hidden="true" className="h-4 w-4" />
                  <span className="min-[430px]:hidden">{slot.replace(/:00/g, "")}</span>
                  <span className="hidden min-[430px]:inline">{slot}</span>
                </span>
              </>
            )}
          </button>
        )}

        {/* Search: own row on phones, fills the middle on desktop */}
        <div className="order-last w-full md:order-none md:min-w-0 md:flex-1">
          <SearchBox shortcut placeholder="Fıstık, lokum, kahve ara" className="w-full md:mx-auto md:max-w-[560px]" />
        </div>

        {/* Icons */}
        <nav aria-label="Hesap ve sepet" className="flex shrink-0 items-center gap-1.5">
          <Link href="/favorilerim" aria-label={fav.count ? `Favoriler, ${fav.count} ürün` : "Favoriler"} className="relative grid h-11 w-11 place-items-center rounded-full bg-white/10 hover:bg-white/15 md:hidden">
            <Heart aria-hidden="true" className="h-[22px] w-[22px]" />
            {fav.count > 0 && <Badge n={fav.count} />}
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label="Menüyü aç"
            className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/10 md:hidden"
          >
            <Menu aria-hidden="true" className="h-6 w-6" />
          </button>
          <Link href="/favorilerim" className={cn(deskBtn, "hidden md:flex")}>
            <Heart aria-hidden="true" className="h-[18px] w-[18px] text-gold-400" />
            <span className="hidden xl:inline">Favorilerim</span>
            <span className="sr-only xl:hidden">Favorilerim</span>
            {fav.count > 0 && <Badge n={fav.count} />}
          </Link>
          <Link href={signedIn ? "/hesabim" : "/giris"} className={cn(deskBtn, "hidden md:flex")}>
            <User aria-hidden="true" className="h-[18px] w-[18px]" />
            <span className="hidden xl:inline">{signedIn ? "Hesabım" : "Giriş yap"}</span>
            <span className="sr-only xl:hidden">{signedIn ? "Hesabım" : "Giriş yap"}</span>
          </Link>
          {ordering && (
            <button type="button" onClick={() => drawer.setOpen(true)} aria-label={cart.count ? `Sepet, ${cart.count} ürün` : "Sepet"} className="relative hidden min-h-[44px] items-center gap-2 rounded-full bg-gold-400 px-4 text-[14px] font-bold text-forest-950 hover:bg-[#D3922C] md:flex">
              <ShoppingBasket aria-hidden="true" className="h-5 w-5" />
              <span className="tabular-nums">{cart.count > 0 && cartTotal > 0 ? formatTry(cartTotal) : "Sepet"}</span>
            </button>
          )}
        </nav>
      </div>

      {/* Category tabs (tablet/desktop; phones use the home grid and the bottom bar) */}
      <nav aria-label="Kategoriler" className="hidden border-t border-white/10 md:block">
        <div className="container-site no-scrollbar flex items-center gap-1 overflow-x-auto py-1.5">
          {tabs.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={isActive(t.href) ? "page" : undefined}
              className={cn(
                "flex min-h-[36px] flex-none items-center rounded-full px-3.5 text-[14px] font-semibold text-cream-50/85 hover:bg-white/10 hover:text-white",
                isActive(t.href) && "bg-gold-400 text-forest-950 hover:bg-gold-400 hover:text-forest-950",
              )}
            >
              {t.label}
            </Link>
          ))}
          <span className="ml-auto hidden gap-1 lg:flex">
            {[
              { href: "/hakkimizda", label: "Hakkımızda" },
              { href: "/iletisim", label: "İletişim" },
            ].map((t) => (
              <Link key={t.href} href={t.href} aria-current={isActive(t.href) ? "page" : undefined} className={cn("flex min-h-[36px] items-center rounded-full px-3 text-[14px] text-cream-50/75 hover:text-white", isActive(t.href) && "text-gold-200")}>
                {t.label}
              </Link>
            ))}
            <a href={whatsappUrl(site.whatsappNumber, GENERIC_MESSAGE)} target="_blank" rel="noopener noreferrer" className="flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-[14px] text-cream-50/75 hover:text-white">
              <WhatsAppIcon className="h-4 w-4" /> WhatsApp
            </a>
          </span>
        </div>
      </nav>

      {/* Mobile / tablet menu sheet */}
      <div hidden={!menuOpen} className="fixed inset-0 z-50 md:hidden">
        <div className="absolute inset-0 bg-forest-950/60" onClick={() => setMenuOpen(false)} aria-hidden="true" />
        <div
          ref={menuRef}
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Menü"
          tabIndex={-1}
          className="absolute inset-y-0 right-0 flex w-[min(100%,380px)] flex-col overflow-y-auto bg-cream-50 text-ink-900 shadow-card"
        >
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <span className="font-display text-xl text-forest-900">Menü</span>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Menüyü kapat"
              className="flex h-11 w-11 items-center justify-center rounded-md text-forest-900 hover:bg-cream-100"
            >
              <X aria-hidden="true" className="h-6 w-6" />
            </button>
          </div>
          <nav aria-label="Mobil menü" className="px-2">
            <p className="px-3 pb-1 pt-2 text-xs font-semibold text-ink-600">Kategoriler</p>
            <ul>
              <li>
                <MenuLink href="/urunler" onClick={() => setMenuOpen(false)}>
                  Tüm Ürünler
                </MenuLink>
              </li>
              {categories.map((c) => (
                <li key={c.slug}>
                  <MenuLink href={`/kategori/${c.slug}`} onClick={() => setMenuOpen(false)}>
                    {c.name}
                  </MenuLink>
                </li>
              ))}
            </ul>
            <p className="mt-2 border-t border-line px-3 pb-1 pt-3 text-xs font-semibold text-ink-600">Alışveriş</p>
            <ul>
              <li>
                <MenuLink href="/sepet" onClick={() => setMenuOpen(false)}>
                  Sepetim{cart.count > 0 ? ` (${cart.count})` : ""}
                </MenuLink>
              </li>
              <li>
                <MenuLink href="/favorilerim" onClick={() => setMenuOpen(false)}>
                  Favorilerim{fav.count > 0 ? ` (${fav.count})` : ""}
                </MenuLink>
              </li>
              {signedIn ? (
                <li>
                  <MenuLink href="/hesabim" onClick={() => setMenuOpen(false)}>
                    Hesabım ve Siparişlerim
                  </MenuLink>
                </li>
              ) : (
                <>
                  <li>
                    <MenuLink href="/giris" onClick={() => setMenuOpen(false)}>
                      Giriş Yap
                    </MenuLink>
                  </li>
                  <li>
                    <MenuLink href="/kayit" onClick={() => setMenuOpen(false)}>
                      Kayıt Ol
                    </MenuLink>
                  </li>
                </>
              )}
            </ul>
            <p className="mt-2 border-t border-line px-3 pb-1 pt-3 text-xs font-semibold text-ink-600">Keyfi Kapıda</p>
            <ul>
              {[
                { href: "/hediye", label: "Hediye ve Özel Gün" },
                { href: "/kampanyalar", label: "Kampanyalar" },
                { href: "/hakkimizda", label: "Hakkımızda" },
                { href: "/sikca-sorulan-sorular", label: "Sıkça Sorulan Sorular" },
                { href: "/iletisim", label: "İletişim" },
              ].map((l) => (
                <li key={l.href}>
                  <MenuLink href={l.href} onClick={() => setMenuOpen(false)}>
                    {l.label}
                  </MenuLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-auto space-y-3 border-t border-line px-5 py-5">
            <a href={whatsappUrl(site.whatsappNumber, GENERIC_MESSAGE)} target="_blank" rel="noopener noreferrer" className="btn-primary w-full">
              <WhatsAppIcon className="h-6 w-6" />
              WhatsApp’tan Sor
            </a>
            <p className="flex items-center gap-2 text-sm text-ink-600">
              <MapPin aria-hidden="true" className="h-4 w-4 text-gold-600" />
              {site.shortAddress}
            </p>
            <a href={site.instagram.url} target="_blank" rel="noopener noreferrer" className="flex min-h-[32px] items-center gap-2 text-sm font-medium text-forest-900">
              <Instagram aria-hidden="true" className="h-4 w-4" />
              Instagram {site.instagram.handle}
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}

function MenuLink({ href, children, onClick }: { href: string; children: React.ReactNode; onClick: () => void }) {
  return (
    <Link href={href} onClick={onClick} className="flex min-h-[38px] items-center justify-between rounded-md px-3 text-[15px] font-medium text-forest-900 hover:bg-cream-100">
      {children}
      <ChevronRight aria-hidden="true" className="h-4 w-4 text-gold-600" />
    </Link>
  );
}

function Badge({ n }: { n: number }) {
  return (
    <span aria-hidden="true" className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold-400 px-1 text-[11px] font-bold text-forest-950">
      {n > 99 ? "99+" : n}
    </span>
  );
}
