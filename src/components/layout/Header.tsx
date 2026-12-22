"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Heart, Instagram, MapPin, Menu, ShoppingBag, User, X } from "lucide-react";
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

  const tabs = [{ href: "/urunler", label: "Tüm ürünler" }, ...categories.map((c) => ({ href: `/kategori/${c.slug}`, label: c.name })), { href: "/hediye", label: "Hediye" }, { href: "/kampanyalar", label: "Kampanyalar" }];
  const tl0 = (n: number) => formatTry(n).replace(/,00$/, "");
  const eta = (() => {
    const f = d.firstSlot;
    if (!ordering || !f || !d.earliest) return null;
    if (d.earliest.startsWith("Bugün")) {
      const [h, m] = f.start.split(":").map(Number);
      const close = `${String(Math.max(0, h - 1)).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
      return (
        <span>
          <span className="hidden sm:inline"><b className="text-forest-900">{close}</b>’e kadar sipariş verin, bugün</span>
          <span className="sm:hidden">Bugün</span> <b className="text-forest-900">{f.start}–{f.end}</b> kapınızda
        </span>
      );
    }
    return (
      <span>
        İlk teslimat: <b className="text-forest-900">{d.earliest}</b>
      </span>
    );
  })();
  const iconBtn = "relative flex min-h-[48px] flex-col items-center justify-center rounded-md px-2 text-[12px] font-semibold text-cream-50 hover:bg-white/10";
  const addressLabel = a ? `${a.title} · ${a.neighbourhood}${a.street ? ", " + a.street : ""}` : "Teslimat adresi seçin";
  const addressSub = a ? (d.zone ? `Teslimat ${d.zone.fee === 0 ? "ücretsiz" : tl0(d.zone.fee)}${d.earliest ? ` · ${d.earliest}` : ""}` : "Bu mahalleye teslimat yok") : "Konumunuzla saniyeler içinde";

  return (
    <header
      ref={headerRef}
      className={cn(
        "on-dark sticky top-0 z-40 border-b border-gold-400/50 bg-forest-950 text-cream-50 transition-transform duration-300 motion-reduce:transition-none",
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
      {/* Info strip */}
      <div className="bg-gold-400 text-[12.5px] font-medium text-forest-950 sm:text-[13px]">
        <div className="container-site flex flex-wrap justify-center gap-x-6 gap-y-0.5 py-1.5 text-center">
          {eta}
          <span className={eta ? "hidden sm:inline" : undefined}>
            Kapıda <b className="text-forest-900">nakit veya kartla</b> ödeme
          </span>
          {site.google && (
            <a href={site.google.url} target="_blank" rel="noopener noreferrer" className="hidden hover:underline md:inline">
              Google’da <b className="text-forest-900">{site.google.rating.toLocaleString("tr-TR", { minimumFractionDigits: 1 })} ★</b>
            </a>
          )}
        </div>
      </div>

      {/* Logo · search · address · icons */}
      <div className="container-site flex flex-wrap items-center gap-x-3 gap-y-2 py-2 lg:flex-nowrap lg:gap-5 lg:py-2.5">
        <BrandLogo logo={logo} tagline={tagline} className="max-lg:min-w-0 max-lg:flex-1" />
        <div className="order-last w-full lg:order-none lg:flex lg:min-w-0 lg:flex-1 lg:justify-center">
          <SearchBox size="sm" shortcut tone="dark" placeholder="Fıstık, lokum, kahve ara" className="w-full lg:max-w-[440px]" />
        </div>
        {ordering && (
          <button
            type="button"
            onClick={() => d.openPicker()}
            aria-label={a ? `Teslimat adresi: ${addressLabel}. Değiştir` : "Teslimat adresi seçin"}
            className="ml-auto hidden min-h-[44px] max-w-[230px] items-center gap-2 rounded-lg border border-gold-400/40 px-3 text-left hover:bg-white/10 md:flex lg:ml-0"
          >
            <MapPin aria-hidden="true" className="h-5 w-5 shrink-0 text-gold-400" />
            <span className="min-w-0">
              <strong className="block truncate text-sm font-semibold">{addressLabel}</strong>
              <small className="block truncate text-xs text-cream-100/75">{addressSub}</small>
            </span>
          </button>
        )}
        <nav aria-label="Hesap ve sepet" className={cn("flex shrink-0 items-center", !ordering && "ml-auto", ordering && "ml-auto md:ml-0")}>
          {ordering && (
            <button type="button" onClick={() => d.openPicker()} aria-label="Teslimat adresi" className="flex h-11 w-9 items-center justify-center rounded-md hover:bg-white/10 min-[380px]:w-10 md:hidden">
              <MapPin aria-hidden="true" className="h-5 w-5" />
            </button>
          )}
          <Link href={signedIn ? "/hesabim" : "/giris"} className={cn(iconBtn, "hidden md:flex")}>
            <User aria-hidden="true" className="h-5 w-5" />
            {signedIn ? "Hesabım" : "Giriş / Kayıt"}
          </Link>
          <Link href="/favorilerim" aria-label={fav.count ? `Favoriler, ${fav.count} ürün` : "Favoriler"} className={cn(iconBtn, "w-9 min-[380px]:w-10 md:w-auto")}>
            <Heart aria-hidden="true" className="h-5 w-5" />
            <span className="hidden md:inline">Favoriler</span>
            {fav.count > 0 && <Badge n={fav.count} />}
          </Link>
          <button type="button" onClick={() => drawer.setOpen(true)} aria-label={cart.count ? `Sepet, ${cart.count} ürün` : "Sepet"} className={cn(iconBtn, "hidden md:flex md:w-auto")}>
            <ShoppingBag aria-hidden="true" className="h-5 w-5" />
            <span className="hidden tabular-nums md:inline">{cart.count > 0 && cartTotal > 0 ? formatTry(cartTotal) : "Sepet"}</span>
            {cart.count > 0 && <Badge n={cart.count} />}
          </button>
          <a href={whatsappUrl(site.whatsappNumber, GENERIC_MESSAGE)} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp’tan Sor" className={cn(iconBtn, "hidden md:flex")}>
            <WhatsAppIcon className="h-5 w-5" />
            WhatsApp
          </a>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label="Menüyü aç"
            className="flex h-11 w-9 items-center justify-center rounded-md hover:bg-white/10 min-[380px]:w-10 md:hidden"
          >
            <Menu aria-hidden="true" className="h-6 w-6" />
          </button>
        </nav>
      </div>

      {/* Category tabs */}
      <nav aria-label="Kategoriler" className="border-t border-white/10">
        <div className="container-site flex items-center gap-1 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {tabs.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={isActive(t.href) ? "page" : undefined}
              className={cn(
                "flex min-h-[38px] flex-none items-center rounded-full px-3.5 text-[14.5px] font-medium text-cream-50/90 hover:bg-white/10 hover:text-white",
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
              <Link key={t.href} href={t.href} aria-current={isActive(t.href) ? "page" : undefined} className={cn("flex min-h-[38px] items-center rounded-full px-3 text-[14.5px] text-cream-50/80 hover:text-white", isActive(t.href) && "text-gold-200")}>
                {t.label}
              </Link>
            ))}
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
            <p className="mt-3 border-t border-line px-3 pb-1 pt-4 text-xs font-semibold text-ink-600">Keyfi Kapıda</p>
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
