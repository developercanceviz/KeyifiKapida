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
