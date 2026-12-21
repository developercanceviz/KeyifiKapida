import { LegalPagesManager } from "@/components/admin/LegalPagesManager";
import { PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/server";
import { listLegalPages } from "@/lib/legal/service";

export const metadata = { title: "Yasal Metinler" };

export default async function LegalAdminPage() {
  await requireAdmin("OWNER");
  const pages = await listLegalPages();
  return (
    <>
      <PageTitle
        title="Yasal Metinler"
        description="Sözleşme ve politika metinleri mağaza veya hukuk danışmanı tarafından hazırlanmalıdır. Satıcı unvanı, vergi ve sicil bilgileri “Mağaza Bilgileri → Yasal bilgiler” sekmesindedir."
      />
      <LegalPagesManager pages={pages} />
    </>
  );
}
