import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getOrderAdmin } from "@/lib/orders/service";
import { OrderManager } from "@/components/admin/OrderManager";

export const metadata = { title: "Sipariş" };

export default async function OrderAdminPage({ params }: { params: { id: string } }) {
  const order = await getOrderAdmin(params.id);
  if (!order) notFound();
  return (
    <>
      <Link href="/admin/siparisler" className="mb-3 inline-flex min-h-[36px] items-center gap-1.5 text-sm font-semibold text-forest-900 print:hidden">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Siparişler
      </Link>
      <OrderManager order={order} />
    </>
  );
}
