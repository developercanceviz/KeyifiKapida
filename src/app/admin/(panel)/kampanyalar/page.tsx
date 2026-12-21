import { listCampaigns } from "@/lib/admin/services";
import { CampaignsManager } from "@/components/admin/CampaignsManager";
import { PageTitle } from "@/components/admin/ui";

export const metadata = { title: "Kampanyalar" };

export default async function CampaignsAdminPage() {
  const rows = await listCampaigns();
  return (
    <>
      <PageTitle title="Kampanyalar" description="İndirim ve özel teklifler. Koşulları açık yazın; süresi dolan kampanya sitede otomatik gizlenir." />
      <CampaignsManager
        campaigns={rows.map((c) => ({
          id: c.id,
          slug: c.slug,
          title: c.title,
          description: c.description,
          terms: c.terms,
          startsAt: c.startsAt.toISOString(),
          endsAt: c.endsAt.toISOString(),
          published: c.published,
        }))}
      />
    </>
  );
}
