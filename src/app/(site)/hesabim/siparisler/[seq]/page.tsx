import { notFound } from "next/navigation";
import { OrderDetail } from "@/components/account/OrderDetail";
import { requireCustomer } from "@/lib/customer/auth";
import { getCustomerOrder } from "@/lib/orders/service";
import { getSettings } from "@/lib/settings";
import { reviewableProducts } from "@/lib/reviews/service";
import { mailEnabled } from "@/lib/mail";

export default async function OrderDetailPage({ params, searchParams }: { params: { seq: string }; searchParams: { yeni?: string } }) {
  const c = await requireCustomer(`/hesabim/siparisler/${params.seq}`);
  const seq = Number(params.seq);
  if (!Number.isInteger(seq) || seq < 1) notFound();
  const [o, settings] = await Promise.all([getCustomerOrder(c.id, seq), getSettings()]);
  if (!o) notFound();
  const reviewables = await reviewableProducts(o.id);
  return (
    <OrderDetail
      order={o}
      whatsappNumber={settings.whatsappNumber}
      isNew={searchParams.yeni === "1"}
      back={{ href: "/hesabim", label: "Siparişlerim" }}
      cancel={{ seq: o.seq }}
      docsBase={`/hesabim/siparisler/${o.seq}/belge`}
      mail={mailEnabled()}
      reviewables={reviewables}
    />
  );
}
