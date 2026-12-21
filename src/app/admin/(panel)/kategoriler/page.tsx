import { listCategoriesAdmin } from "@/lib/admin/services";
import { listMediaItems } from "@/lib/admin/media";
import { CategoriesManager } from "@/components/admin/CategoriesManager";
import { PageTitle } from "@/components/admin/ui";

export const metadata = { title: "Kategoriler" };

export default async function CategoriesPage() {
  const [categories, media] = await Promise.all([listCategoriesAdmin(), listMediaItems()]);
  return (
    <>
      <PageTitle title="Kategoriler" description="Menüde ve ana sayfada görünen ürün grupları. İlk dört kategori üst menüde yer alır." />
      <CategoriesManager categories={categories} media={media} />
    </>
  );
}
