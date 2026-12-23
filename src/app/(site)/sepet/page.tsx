import type { Metadata } from "next";
import { CartView } from "@/components/cart/CartView";

export const metadata: Metadata = { title: "Sepetim", robots: { index: false, follow: false } };

export default function CartPage() {
  return (
    <div className="container-site py-4 lg:py-10">
      <CartView />
    </div>
  );
}
