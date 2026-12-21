import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import { getSiteUrl, isIndexable } from "@/lib/site";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-manrope", display: "swap" });
const fraunces = Fraunces({ subsets: ["latin", "latin-ext"], weight: ["600", "700"], variable: "--font-fraunces", display: "swap" });

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
  title: {
    default: "Keyfi Kapıda | Keyf-i Kuruyemiş — Konya’da kapıda ödemeli kuruyemiş, kahve, lokum",
    template: "%s | Keyfi Kapıda",
  },
  description: "Keyfi Kapıda: Keyf-i Kuruyemiş’in Konya içi sipariş sitesi. Kuruyemiş, kahve, lokum ve baharat aynı gün kapınızda; ödeme kapıda nakit veya kartla.",
  applicationName: "Keyfi Kapıda",
  openGraph: {
    type: "website",
    locale: "tr_TR",
    siteName: "Keyfi Kapıda",
    ...(siteUrl ? { images: [{ url: "/images/site/hero.webp", width: 1774, height: 887, alt: "Kuruyemiş, lokum ve Türk kahvesi" }] } : {}),
  },
  robots: isIndexable() ? { index: true, follow: true } : { index: false, follow: false },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#071F1A",
  width: "device-width",
  initialScale: 1,
};

/** Root shell only — the storefront chrome lives in (site)/layout, the admin in admin/layout. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${jakarta.variable} ${fraunces.variable}`}>
      <body className="flex min-h-screen flex-col overflow-x-hidden">{children}</body>
    </html>
  );
}
