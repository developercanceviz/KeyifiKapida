import { listCategoriesAdmin } from "@/lib/admin/services";
import { listMediaItems } from "@/lib/admin/media";
import { ProductForm } from "@/components/admin/ProductForm";

export const metadata = { title: "Yeni ürün" };

export default async function NewProductPage() {
  const [categories, media] = await Promise.all([listCategoriesAdmin(), listMediaItems()]);
  return <ProductForm product={null} categories={categories.map((c) => ({ slug: c.slug, name: c.name }))} media={media} />;
}
