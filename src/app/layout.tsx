import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Wix_Madefor_Display } from "next/font/google";
import { getSiteUrl, isIndexable } from "@/lib/site";
import "./globals.css";

const instrument = Instrument_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-instrument", display: "swap" });
// Headings and prices are always bold: only the 700/800 faces are loaded.
const wix = Wix_Madefor_Display({ subsets: ["latin", "latin-ext"], weight: ["700", "800"], variable: "--font-wix", display: "swap" });

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
  title: {
    default: "Keyfi Kapıda | Keyf-i Kuruyemiş – Konya",
    template: "%s | Keyfi Kapıda",
  },
  description: "Keyfi Kapıda: Konya Karatay’da kuruyemiş, kahve, lokum, baharat, çikolata ve şekerleme. Ürünleri inceleyin, WhatsApp’tan sorun.",
  applicationName: "Keyfi Kapıda",
  openGraph: {
    type: "website",
    locale: "tr_TR",
    siteName: "Keyfi Kapıda",
    // Link previews (WhatsApp, Instagram…) show the shop's round badge.
    ...(siteUrl ? { images: [{ url: "/brand/logo-rozet-1024.png", width: 1024, height: 1024, alt: "Keyfi Kapıda – Keyf-i Kuruyemiş rozet logosu" }] } : {}),
  },
  twitter: { card: "summary" },
  manifest: "/manifest.webmanifest",
  robots: isIndexable() ? { index: true, follow: true } : { index: false, follow: false },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0F2A22",
  width: "device-width",
  initialScale: 1,
};

/** Root shell only — the storefront chrome lives in (site)/layout, the admin in admin/layout. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${instrument.variable} ${wix.variable}`}>
      <body className="flex min-h-screen flex-col overflow-x-hidden [overflow-x:clip]">{children}</body>
    </html>
  );
}
