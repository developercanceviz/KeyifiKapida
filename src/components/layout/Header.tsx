"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Heart, Instagram, MapPin, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { useFavorites } from "@/components/favorites/FavoritesProvider";
import { useCart } from "@/components/cart/CartProvider";
import { useCartDrawer } from "@/components/shop/CartDrawer";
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
}: {
  categories: { slug: string; name: string }[];
  logo: { src: string; width: number; height: number } | null;
}) {
  const site = useSite();
  // Desktop nav: catalog + first four categories + about/contact (as in the reference concept).
  const primaryNav = [
    { href: "/urunler", label: "Ürünler" },
    ...categories.slice(0, 4).map((c) => ({ href: `/kategori/${c.slug}`, label: c.name })),
    { href: "/hakkimizda", label: "Hakkımızda" },
    { href: "/iletisim", label: "İletişim" },
  ];
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const menuRef = useDialog(menuOpen, () => setMenuOpen(false));

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const cart = useCart();
  const drawer = useCartDrawer();
  const fav = useFavorites();
  // Pages are static: read the non-secret hint cookie after mount to label the account link.
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => setSignedIn(/(?:^|;\s*)kk_cs=1/.test(document.cookie)), [pathname]);

  return (
    <header className="on-dark sticky top-0 z-40 border-b border-gold-400/50 bg-forest-950 text-cream-50">
      <a
        href="#icerik"
        className="sr-only z-50 rounded bg-gold-200 px-4 py-2 font-semibold text-forest-950 focus:not-sr-only focus:absolute focus:left-4 focus:top-2"
      >
        İçeriğe geç
      </a>
      <div className="container-site flex h-[72px] items-center gap-3 sm:gap-4 lg:h-20">
        <BrandLogo logo={logo} />

        <nav aria-label="Ana menü" className="ml-auto hidden xl:block">
          <ul className="flex items-center gap-1">
            {primaryNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={cn(
                    "relative inline-flex min-h-[44px] items-center rounded-md px-3 text-[15px] font-medium text-cream-50/90 hover:text-white",
                    "after:absolute after:inset-x-3 after:bottom-2 after:h-px after:bg-gold-400 after:opacity-0 after:transition-opacity hover:after:opacity-100",
                    isActive(item.href) && "text-white after:opacity-100",
                  )}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex shrink-0 items-center sm:gap-1 xl:ml-4">
          <button
            type="button"
            onClick={() => setSearchOpen((o) => !o)}
            aria-expanded={searchOpen}
            aria-controls="header-search"
            aria-label={searchOpen ? "Aramayı kapat" : "Ürün ara"}
            className="flex h-11 w-9 items-center justify-center rounded-md text-cream-50 hover:bg-white/10 sm:w-11"
          >
            {searchOpen ? <X aria-hidden="true" className="h-5 w-5" /> : <Search aria-hidden="true" className="h-5 w-5" />}
          </button>
          <Link
            href="/favorilerim"
            aria-label={fav.count ? `Favorilerim, ${fav.count} ürün` : "Favorilerim"}
            title="Favorilerim"
            className="relative flex h-11 w-9 items-center justify-center rounded-md text-cream-50 hover:bg-white/10 sm:w-11"
          >
            <Heart aria-hidden="true" className="h-5 w-5" />
            {fav.count > 0 && <Badge n={fav.count} />}
          </Link>
          {signedIn ? (
            <Link href="/hesabim" aria-label="Hesabım" title="Hesabım" className="hidden flex h-11 w-9 items-center justify-center rounded-md text-cream-50 hover:bg-white/10 sm:w-11 sm:flex">
              <User aria-hidden="true" className="h-5 w-5" />
            </Link>
          ) : (
            <>
              <Link href="/giris" aria-label="Giriş yap" title="Giriş yap" className="hidden flex h-11 w-9 items-center justify-center rounded-md text-cream-50 hover:bg-white/10 sm:w-11 sm:flex 2xl:hidden">
                <User aria-hidden="true" className="h-5 w-5" />
              </Link>
              <Link href="/giris" className="hidden min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-[14px] font-medium text-cream-50/90 hover:bg-white/10 hover:text-white 2xl:inline-flex">
                <User aria-hidden="true" className="h-4 w-4" />
                Giriş Yap
              </Link>
              <Link href="/kayit" className="mx-1 hidden min-h-[40px] items-center whitespace-nowrap rounded-md bg-gold-400 px-3.5 text-[14px] font-semibold text-forest-950 hover:bg-gold-200 lg:inline-flex">
                Kayıt Ol
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={() => drawer.setOpen(true)}
            aria-label={cart.count ? `Sepet, ${cart.count} ürün` : "Sepet"}
            title="Sepet"
            className="relative flex h-11 w-9 items-center justify-center rounded-md text-cream-50 hover:bg-white/10 sm:w-11"
          >
            <ShoppingBag aria-hidden="true" className="h-5 w-5" />
            {cart.count > 0 && <Badge n={cart.count} />}
          </button>
          <a
            href={whatsappUrl(site.whatsappNumber, GENERIC_MESSAGE)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp’tan Sor"
            title="WhatsApp’tan Sor"
            className="btn hidden border border-gold-400/70 px-2.5 text-[14px] text-cream-50 hover:bg-white/10 md:inline-flex 2xl:px-4"
          >
            <WhatsAppIcon className="h-6 w-6" />
            <span className="hidden 2xl:inline">WhatsApp’tan Sor</span>
          </a>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label="Menüyü aç"
            className="flex h-11 w-9 items-center justify-center rounded-md hover:bg-white/10 sm:w-11 xl:hidden"
          >
            <Menu aria-hidden="true" className="h-6 w-6" />
          </button>
        </div>
      </div>

      <div id="header-search" hidden={!searchOpen} className="border-t border-gold-400/20 bg-forest-950">
        <div className="container-site py-3">
          {searchOpen && <SearchBox autoFocus tone="dark" className="mx-auto max-w-2xl" onNavigate={() => setSearchOpen(false)} />}
        </div>
      </div>

      {/* Mobile / tablet menu sheet */}
      <div hidden={!menuOpen} className="fixed inset-0 z-50 xl:hidden">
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
          <div className="px-5 py-4">
            <SearchBox onNavigate={() => setMenuOpen(false)} />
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
            <p className="mt-3 border-t border-line px-3 pb-1 pt-4 text-xs font-semibold text-ink-600">Alışveriş</p>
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
            <p className="mt-3 border-t border-line px-3 pb-1 pt-4 text-xs font-semibold text-ink-600">Keyf-i Kuruyemiş</p>
            <ul>
              {[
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
            <a href={site.instagram.url} target="_blank" rel="noopener noreferrer" className="flex min-h-[44px] items-center gap-2 text-sm font-medium text-forest-900">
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
    <Link href={href} onClick={onClick} className="flex min-h-[48px] items-center justify-between rounded-md px-3 text-[16px] font-medium text-forest-900 hover:bg-cream-100">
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
