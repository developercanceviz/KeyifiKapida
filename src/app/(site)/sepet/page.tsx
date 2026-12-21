import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/primitives";
import { CartView } from "@/components/cart/CartView";

export const metadata: Metadata = { title: "Sepetim", robots: { index: false, follow: false } };

export default function CartPage() {
  return (
    <>
      <PageHeader title="Sepetim" crumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "Sepetim" }]} />
      <div className="container-site py-10 lg:py-14">
        <CartView />
      </div>
    </>
  );
}
