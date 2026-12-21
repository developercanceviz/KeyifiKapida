import { ReviewsManager } from "@/components/admin/ReviewsManager";
import { PageTitle } from "@/components/admin/ui";
import { listReviewsAdmin, listStockAlerts } from "@/lib/reviews/service";
import { requireAdmin } from "@/lib/auth/server";

export const metadata = { title: "Yorumlar ve Talepler" };
export const dynamic = "force-dynamic";

export default async function ReviewsAdminPage() {
  await requireAdmin();
  const [reviews, alerts] = await Promise.all([listReviewsAdmin(), listStockAlerts()]);
  return (
    <>
      <PageTitle title="Yorumlar ve Talepler" description="Doğrulanmış alıcı yorumları ve tükenen ürünler için “Gelince haber ver” talepleri." />
      <ReviewsManager reviews={reviews} alerts={alerts} />
    </>
  );
}
