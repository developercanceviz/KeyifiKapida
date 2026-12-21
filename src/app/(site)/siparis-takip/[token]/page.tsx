import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderDetail } from "@/components/account/OrderDetail";
import { getOrderByToken } from "@/lib/orders/service";
import { getSettings } from "@/lib/settings";
import { reviewableProducts } from "@/lib/reviews/service";
import { mailEnabled } from "@/lib/mail";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sipariş Takibi", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** Guest order tracking. The token in the link is the only key, so the page is never cached or indexed. */
export default async function GuestOrderPage({ params, searchParams }: { params: { token: string }; searchParams: { yeni?: string } }) {
  const [o, settings] = await Promise.all([getOrderByToken(params.token), getSettings()]);
  if (!o) notFound();
  const reviewables = await reviewableProducts(o.id);
  return (
    <div className="container-site section-y max-w-4xl">
      <OrderDetail
        order={o}
        whatsappNumber={settings.whatsappNumber}
        isNew={searchParams.yeni === "1"}
        cancel={{ token: o.accessToken }}
        docsBase={`/siparis-takip/${o.accessToken}/belge`}
        mail={mailEnabled()}
      reviewables={reviewables}
      />
    </div>
  );
}
