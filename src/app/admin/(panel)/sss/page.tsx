import { listFaq } from "@/lib/admin/services";
import { FAQ_GROUPS } from "@/lib/settings";
import { FaqManager } from "@/components/admin/FaqManager";
import { PageTitle } from "@/components/admin/ui";

export const metadata = { title: "Sıkça Sorulanlar" };

export default async function FaqAdminPage() {
  const items = await listFaq();
  return (
    <>
      <PageTitle title="Sıkça Sorulan Sorular" description="Yalnızca onaylanan cevaplar sitede görünür. Taslaklar mağaza tarafından doğrulanmayı bekler." />
      <FaqManager items={items.map(({ id, groupKey, question, answer, approved, sortOrder }) => ({ id, groupKey, question, answer, approved, sortOrder }))} groups={FAQ_GROUPS} />
    </>
  );
}
