import { Header } from "./Header";
import { Footer } from "./Footer";
import { SiteProvider } from "./SiteProvider";
import { CartProvider } from "@/components/cart/CartProvider";
import { CartToast } from "@/components/cart/CartToast";
import { CookieConsent } from "./CookieConsent";
import { FavoritesProvider } from "@/components/favorites/FavoritesProvider";
import { getCategories } from "@/lib/catalog";
import { getSettings, toPublicInfo } from "@/lib/settings";

/** Storefront header, footer, optional announcement bar and client context. */
export async function SiteChrome({ children }: { children: React.ReactNode }) {
  const [settings, categories] = await Promise.all([getSettings(), getCategories()]);
  const navCategories = categories.map((c) => ({ slug: c.slug, name: c.name }));
  return (
    <SiteProvider value={toPublicInfo(settings)}>
      <CartProvider>
      <FavoritesProvider>
      {settings.announcement && (
        <p className="bg-gold-200 px-4 py-2 text-center text-sm font-semibold text-forest-950">{settings.announcement}</p>
      )}
      <Header categories={navCategories} logo={settings.logo} />
      <main id="icerik" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <Footer categories={navCategories} settings={settings} />
      {settings.orders.enabled && <CartToast />}
      {settings.gaMeasurementId && <CookieConsent gaId={settings.gaMeasurementId} />}
      </FavoritesProvider>
      </CartProvider>
    </SiteProvider>
  );
}
