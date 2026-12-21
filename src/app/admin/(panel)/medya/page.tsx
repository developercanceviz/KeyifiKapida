import { prisma } from "@/lib/db";
import { MediaManager } from "@/components/admin/MediaManager";
import { PageTitle } from "@/components/admin/ui";

export const metadata = { title: "Medya" };

export default async function MediaPage() {
  const media = await prisma.media.findMany({ orderBy: { createdAt: "desc" }, select: { id: true, url: true, alt: true, width: true, height: true, size: true } });
  return (
    <>
      <PageTitle title="Medya" description="Tüm ürün, kategori ve mağaza görselleri. Kullanımdaki bir görsel silinemez." />
      <MediaManager media={media} />
    </>
  );
}
