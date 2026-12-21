import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/primitives";
import { CheckoutForm } from "@/components/cart/CheckoutForm";
import { formatPhone, requireCustomer } from "@/lib/customer/auth";
import { listAddresses } from "@/lib/orders/service";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Siparişi Tamamla", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const customer = await requireCustomer("/siparis");
  const [addresses, settings] = await Promise.all([listAddresses(customer.id), getSettings()]);
  return (
    <>
      <PageHeader title="Siparişi Tamamla" crumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "Sepetim", href: "/sepet" }, { label: "Siparişi Tamamla" }]} />
      <div className="container-site py-10 lg:py-14">
        <CheckoutForm
          customer={{ name: customer.name, phone: formatPhone(customer.phone) }}
          hasTerms={settings.orders.hasTerms}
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
