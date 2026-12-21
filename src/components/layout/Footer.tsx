import Link from "next/link";
import { Instagram, MapPin } from "lucide-react";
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
          <BrandLogo logo={settings.logo} />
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
            <li><FooterLink href="/kampanyalar">Kampanyalar</FooterLink></li>
            <li><FooterLink href="/hakkimizda">Hakkımızda</FooterLink></li>
            <li><FooterLink href="/sikca-sorulan-sorular">Sıkça Sorulan Sorular</FooterLink></li>
            {settings.orders.enabled && <li><FooterLink href="/hesabim">Hesabım ve Siparişlerim</FooterLink></li>}
            {settings.orders.hasTerms && <li><FooterLink href="/satis-kosullari">Satış ve Teslimat Koşulları</FooterLink></li>}
            <li><FooterLink href="/gizlilik-politikasi">Gizlilik Politikası</FooterLink></li>
          </ul>
        </nav>

        <div>
          <h2 className="font-display text-lg text-gold-200">İletişim</h2>
          <ul className="mt-3 space-y-1 text-sm">
            <li className="flex min-h-[44px] items-center gap-2 text-cream-100/90">
              <MapPin aria-hidden="true" className="h-4 w-4 shrink-0 text-gold-400" />
              {settings.shortAddress}
            </li>
            <li>
              <a href={whatsappUrl(settings.whatsappNumber, GENERIC_MESSAGE)} target="_blank" rel="noopener noreferrer" className="flex min-h-[44px] items-center gap-2 text-cream-100/90 hover:text-white">
                <WhatsAppIcon className="h-5 w-5" />
                WhatsApp: {settings.whatsappDisplay}
              </a>
            </li>
            <li>
              <a href={settings.instagram.url} target="_blank" rel="noopener noreferrer" className="flex min-h-[44px] items-center gap-2 text-cream-100/90 hover:text-white">
                <Instagram aria-hidden="true" className="h-4 w-4 shrink-0 text-gold-400" />
                Instagram: {settings.instagram.handle}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-gold-400/20">
        <div className="container-site flex flex-col gap-1 py-5 text-xs text-cream-100/70 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} Keyf-i Kuruyemiş</p>
          <p>Karatay / Konya</p>
        </div>
      </div>
    </footer>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex min-h-[40px] items-center text-sm text-cream-100/90 underline-offset-4 hover:text-white hover:underline">
      {children}
    </Link>
  );
}
