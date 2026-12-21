import { Header, BottomNav } from "./Header";
import { Footer } from "./Footer";
import { SiteProvider } from "./SiteProvider";
import { CartProvider } from "@/components/cart/CartProvider";
import { CookieConsent } from "./CookieConsent";
import { FavoritesProvider } from "@/components/favorites/FavoritesProvider";
import { ToastProvider } from "@/components/shop/ToastProvider";
import { DeliveryProvider } from "@/components/shop/DeliveryProvider";
import { CartBar, CartDrawerProvider } from "@/components/shop/CartDrawer";
import { AddressPicker } from "@/components/shop/AddressPicker";
import { WhatsAppFab } from "./WhatsAppFab";
import { BUNDLE_CATEGORY, getCategories } from "@/lib/catalog";
import { getSettings, toPublicInfo } from "@/lib/settings";

/** Storefront header, footer, optional announcement bar and client context. */
export async function SiteChrome({ children }: { children: React.ReactNode }) {
  const [settings, categories] = await Promise.all([getSettings(), getCategories()]);
  const navCategories = categories.filter((c) => c.slug !== BUNDLE_CATEGORY).map((c) => ({ slug: c.slug, name: c.name }));
  return (
    <SiteProvider value={toPublicInfo(settings)}>
      <CartProvider>
        <FavoritesProvider>
          <ToastProvider>
            <DeliveryProvider>
              <CartDrawerProvider>
                {settings.announcement && <p className="bg-gold-200 px-4 py-2 text-center text-sm font-semibold text-forest-950">{settings.announcement}</p>}
                <Header categories={navCategories} logo={settings.logo} />
                <main id="icerik" tabIndex={-1} className="flex-1 outline-none">
                  {children}
                </main>
                <Footer categories={navCategories} settings={settings} />
                {/* Room for the phone bottom bar and cart bar */}
                <div aria-hidden="true" className="h-[136px] bg-forest-950 md:hidden" />
                <WhatsAppFab />
                <CartBar />
                <BottomNav />
                <AddressPicker />
                <CookieConsent gaId={settings.gaMeasurementId} />
              </CartDrawerProvider>
            </DeliveryProvider>
          </ToastProvider>
        </FavoritesProvider>
      </CartProvider>
    </SiteProvider>
  );
}
