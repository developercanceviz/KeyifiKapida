import Link from "next/link";
import { Instagram, Mail, MapPin, Phone } from "lucide-react";
import { LEGAL_PAGES } from "@/lib/legal/pages";
import { CookieSettingsLink } from "./CookieConsent";
import { BrandLogo } from "./BrandLogo";
import { Ornament } from "@/components/ui/primitives";
import type { SiteSettings } from "@/lib/settings";
import { GENERIC_MESSAGE, whatsappUrl } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";

export function Footer({ categories, settings }: { categories: { slug: string; name: string }[]; settings: SiteSettings }) {
  return (
    <footer className="on-dark border-t border-gold-400/50 bg-forest-950 text-cream-50">
      <div className="container-site grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-4 lg:py-16">
        <div>
          <BrandLogo logo={settings.logo} tagline={settings.brandTagline} priority={false} />
          <p className="mt-4 max-w-xs text-sm text-cream-100/80">Kuruyemiş, kahve, lokum, baharat, çikolata ve şekerleme seçkileri.</p>
          <Ornament tone="light" className="mt-5" />
        </div>

        <nav aria-labelledby="footer-categories">
          <h2 id="footer-categories" className="font-display text-lg text-gold-200">
            Kategoriler
          </h2>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 md:grid-cols-1">
            {categories.map((c) => (
              <li key={c.slug}>
                <FooterLink href={`/kategori/${c.slug}`}>{c.name}</FooterLink>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-labelledby="footer-shop">
          <h2 id="footer-shop" className="font-display text-lg text-gold-200">
            Mağaza
          </h2>
          <ul className="mt-3">
            <li><FooterLink href="/urunler">Tüm Ürünler</FooterLink></li>
            <li><FooterLink href="/hediye">Hediye ve Özel Gün</FooterLink></li>
            <li><FooterLink href="/kampanyalar">Kampanyalar</FooterLink></li>
            <li><FooterLink href="/hakkimizda">Hakkımızda</FooterLink></li>
            <li><FooterLink href="/sikca-sorulan-sorular">Sıkça Sorulan Sorular</FooterLink></li>
            <li><FooterLink href="/hesabim">Hesabım ve Siparişlerim</FooterLink></li>
            <li><FooterLink href="/favorilerim">Favorilerim</FooterLink></li>
          </ul>
        </nav>

        <div>
          <h2 className="font-display text-lg text-gold-200">İletişim</h2>
          <ul className="mt-3 text-sm">
            <li className="flex min-h-[32px] items-center gap-2 text-cream-100/90">
              <MapPin aria-hidden="true" className="h-4 w-4 shrink-0 text-gold-400" />
              {settings.shortAddress}
            </li>
            <li>
              <a href={whatsappUrl(settings.whatsappNumber, GENERIC_MESSAGE)} target="_blank" rel="noopener noreferrer" className="flex min-h-[32px] items-center gap-2 text-cream-100/90 hover:text-white">
                <WhatsAppIcon className="h-5 w-5" />
                WhatsApp: {settings.whatsappDisplay}
              </a>
            </li>
            {settings.phone && (
              <li>
                <a href={`tel:${settings.phone.tel}`} className="flex min-h-[32px] items-center gap-2 text-cream-100/90 hover:text-white">
                  <Phone aria-hidden="true" className="h-4 w-4 shrink-0 text-gold-400" />
                  {settings.phone.display}
                </a>
              </li>
            )}
            {settings.seller.email && (
              <li>
                <a href={`mailto:${settings.seller.email}`} className="flex min-h-[32px] items-center gap-2 break-all text-cream-100/90 hover:text-white">
                  <Mail aria-hidden="true" className="h-4 w-4 shrink-0 text-gold-400" />
                  {settings.seller.email}
                </a>
              </li>
            )}
            <li>
              <a href={settings.instagram.url} target="_blank" rel="noopener noreferrer" className="flex min-h-[32px] items-center gap-2 text-cream-100/90 hover:text-white">
                <Instagram aria-hidden="true" className="h-4 w-4 shrink-0 text-gold-400" />
                Instagram: {settings.instagram.handle}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-gold-400/20">
        <div className="container-site grid gap-8 py-8 lg:grid-cols-[1fr_1.2fr]">
          <nav aria-labelledby="footer-legal">
            <h2 id="footer-legal" className="font-display text-lg text-gold-200">
              Yasal
            </h2>
            <ul className="mt-2 grid gap-x-6 sm:grid-cols-2">
              {LEGAL_PAGES.map((p) => (
                <li key={p.slug}>
                  <FooterLink href={`/yasal/${p.slug}`}>{p.title}</FooterLink>
                </li>
              ))}
              {settings.gaMeasurementId && (
                <li>
                  <CookieSettingsLink />
                </li>
              )}
            </ul>
          </nav>
          <SellerBlock settings={settings} />
        </div>
      </div>
      <div className="border-t border-gold-400/20">
        <div className="container-site flex flex-col gap-1 py-5 text-xs text-cream-100/70 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} Keyfi Kapıda</p>
          <p>Fiyatlara KDV dahildir. Ödeme teslimatta ya da mağazadan teslim alırken alınır; online ödeme yoktur.</p>
        </div>
      </div>
      <DevelopedBy />
    </footer>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex min-h-[30px] items-center text-sm text-cream-100/90 underline-offset-4 hover:text-white hover:underline">
      {children}
    </Link>
  );
}

/** Legal seller information (Law 6563 / e-commerce). Only fields the shop has entered are shown. */
function SellerBlock({ settings }: { settings: SiteSettings }) {
  const s = settings.seller;
  const all: [string, React.ReactNode][] = [
    ["Satıcı", s.name],
    ["Adres", s.address],
    ["Telefon", settings.phone?.display ?? settings.whatsappDisplay],
    ["E-posta", s.email],
    ["Vergi dairesi / no", [s.taxOffice, s.taxNumber].filter(Boolean).join(" / ") || null],
    ["Oda sicil no", s.chamberRegistryNo],
    ["Gıda işletme kayıt no", s.foodRegistrationNo],
    [
      "ETBİS",
      s.etbisNo ? (
        s.etbisUrl ? (
          <a href={s.etbisUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-white">
            {s.etbisNo}
          </a>
        ) : (
          s.etbisNo
        )
      ) : null,
    ],
  ];
  const rows = all.filter((r) => !!r[1]);
  if (!s.name && !s.address) return null;
  return (
    <section aria-labelledby="footer-seller">
      <h2 id="footer-seller" className="font-display text-lg text-gold-200">
        Satıcı Bilgileri
      </h2>
      <dl className="mt-3 grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[auto_1fr]">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-cream-100/60">{k}</dt>
            <dd className="text-cream-100/90">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** "Geliştiren PakSoft" credit, centred on a faint line at the very bottom of the footer. */
function DevelopedBy() {
  return (
    <div className="relative border-t border-gold-400/20 py-8">
      <div aria-hidden="true" className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-gradient-to-r from-transparent via-gold-400/30 to-transparent" />
      <div className="relative flex justify-center">
        <a href="https://www.paksofts.com" target="_blank" rel="noopener noreferrer" className="group flex items-center gap-3 bg-forest-950 px-8 sm:px-10">
          <span className="text-[14px] text-cream-100/70 transition-colors group-hover:text-cream-50">Geliştiren</span>
          <span className="flex items-center gap-2 text-gold-400 transition-colors group-hover:text-gold-200">
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6 shrink-0 -rotate-12" aria-hidden="true">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10c1.85 0 3.58-.5 5.08-1.38-.7.13-1.42.21-2.16.21-5.52 0-10-4.48-10-10S9.42 2.83 14.92 2.83c.74 0 1.46.08 2.16.21C15.58 2.5 13.85 2 12 2z" />
            </svg>
            <span className="font-display text-[22px] font-bold tracking-wide">PakSoft</span>
            <span className="sr-only">(yeni sekmede açılır)</span>
          </span>
        </a>
      </div>
    </div>
  );
}
