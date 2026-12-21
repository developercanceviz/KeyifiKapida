import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/primitives";
import { CartView } from "@/components/cart/CartView";
import { getCustomer } from "@/lib/customer/auth";

export const metadata: Metadata = { title: "Sepetim", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function CartPage() {
  const signedIn = !!(await getCustomer());
  return (
    <>
      <PageHeader title="Sepetim" crumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "Sepetim" }]} />
      <div className="container-site py-10 lg:py-14">
        <CartView signedIn={signedIn} />
      </div>
    </>
  );
}
