import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/primitives";
import { CheckoutForm } from "@/components/cart/CheckoutForm";
import { formatPhone, getCustomer } from "@/lib/customer/auth";
import { listAddresses } from "@/lib/orders/service";
import { availableDays, listZones } from "@/lib/delivery/service";
import { getLegalPage } from "@/lib/legal/service";
import { CHECKOUT_DOCS } from "@/lib/legal/pages";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Siparişi Tamamla", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Members and guests (no login required). */
export default async function CheckoutPage() {
  const customer = await getCustomer();
  const [addresses, settings, zones, days, docs] = await Promise.all([
    customer ? listAddresses(customer.id) : Promise.resolve([]),
    getSettings(),
    listZones(true),
    availableDays(),
    Promise.all(CHECKOUT_DOCS.map((s) => getLegalPage(s))),
  ]);
  return (
    <>
      <PageHeader title="Siparişi Tamamla" crumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "Sepetim", href: "/sepet" }, { label: "Siparişi Tamamla" }]} />
      <div className="container-site py-10 lg:py-14">
        <CheckoutForm
          customer={customer ? { name: customer.name, phone: formatPhone(customer.phone), email: customer.email } : null}
          zones={zones.map(({ id, name, fee, minOrderAmount, freeDeliveryThreshold, areas }) => ({ id, name, fee, minOrderAmount, freeDeliveryThreshold, areas }))}
          initialDays={days}
          docs={docs.filter((d) => d && d.sections.length).map((d) => ({ slug: d!.slug, title: d!.title, sections: d!.sections }))}
          seller={settings.seller}
          sellerPhone={settings.phone?.display ?? settings.whatsappDisplay}
          addresses={addresses.map((a) => ({
            id: a.id,
            title: a.title,
            fullName: a.fullName,
            phone: formatPhone(a.phone),
            city: a.city,
            district: a.district,
            neighbourhood: a.neighbourhood,
            line: a.line,
            isDefault: a.isDefault,
          }))}
        />
      </div>
    </>
  );
}
