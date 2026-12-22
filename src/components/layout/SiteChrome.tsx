import { Header } from "./Header";
import { Footer } from "./Footer";
import { SiteProvider } from "./SiteProvider";
import { CartProvider } from "@/components/cart/CartProvider";
import { CookieConsent } from "./CookieConsent";
import { FavoritesProvider } from "@/components/favorites/FavoritesProvider";
import { ToastProvider } from "@/components/shop/ToastProvider";
import { DeliveryProvider } from "@/components/shop/DeliveryProvider";
import { CartDrawerProvider } from "@/components/shop/CartDrawer";
import { AddressPicker } from "@/components/shop/AddressPicker";
import { BottomNav } from "./BottomNav";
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
          <ToastProvider>
            <DeliveryProvider>
              <CartDrawerProvider>
                {settings.announcement && <p className="bg-gold-200 px-4 py-2 text-center text-sm font-semibold text-forest-950">{settings.announcement}</p>}
                <Header categories={navCategories} logo={settings.logo} tagline={settings.brandTagline} />
                <main id="icerik" tabIndex={-1} className="flex-1 outline-none">
                  {children}
                </main>
                <Footer categories={navCategories} settings={settings} />
                <BottomNav categories={categories.map((c) => ({ slug: c.slug, name: c.name, icon: c.icon }))} />
                <AddressPicker />
                {settings.gaMeasurementId && <CookieConsent gaId={settings.gaMeasurementId} />}
              </CartDrawerProvider>
            </DeliveryProvider>
          </ToastProvider>
        </FavoritesProvider>
      </CartProvider>
    </SiteProvider>
  );
}
