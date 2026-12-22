import { listCoupons } from "@/lib/orders/coupons";
import { CouponsManager } from "@/components/admin/CouponsManager";
import { PageTitle } from "@/components/admin/ui";

export const metadata = { title: "Kuponlar" };
export const dynamic = "force-dynamic";

export default async function CouponsAdminPage() {
  const coupons = await listCoupons();
  return (
    <>
      <PageTitle
        title="Kuponlar"
        description="Müşterinin siparişte yazdığı indirim kodları. İptal edilen siparişin kullandığı kupon hakkı geri döner."
      />
      <CouponsManager coupons={coupons} />
    </>
  );
}
