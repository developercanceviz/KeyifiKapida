import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/primitives";
import { CartContents } from "@/components/shop/CartDrawer";

export const metadata: Metadata = { title: "Sepetim", robots: { index: false, follow: false } };

export default function CartPage() {
  return (
    <>
      <PageHeader title="Sepetim" crumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "Sepetim" }]} />
      <div className="container-site py-10 lg:py-14">
        <div className="mx-auto max-w-[520px] rounded-2xl border border-line bg-cream-50 p-5">
          <CartContents page />
        </div>
      </div>
    </>
  );
}
