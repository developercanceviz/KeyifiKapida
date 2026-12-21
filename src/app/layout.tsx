import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope } from "next/font/google";
import { getSiteUrl, isIndexable } from "@/lib/site";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin", "latin-ext"], variable: "--font-manrope", display: "swap" });
const fraunces = Fraunces({ subsets: ["latin", "latin-ext"], variable: "--font-fraunces", display: "swap" });

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
  title: {
    default: "Keyf-i Kuruyemiş | Kuruyemiş, Kahve, Lokum ve Baharat — Karatay, Konya",
    template: "%s | Keyf-i Kuruyemiş",
  },
  description: "Keyf-i Kuruyemiş: Konya Karatay’da kuruyemiş, kahve, lokum, baharat, çikolata ve şekerleme. Ürünleri inceleyin, WhatsApp’tan sorun.",
  applicationName: "Keyf-i Kuruyemiş",
  openGraph: {
    type: "website",
    locale: "tr_TR",
    siteName: "Keyf-i Kuruyemiş",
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
    <html lang="tr" className={`${manrope.variable} ${fraunces.variable}`}>
      <body className="flex min-h-screen flex-col overflow-x-hidden">{children}</body>
    </html>
  );
}
