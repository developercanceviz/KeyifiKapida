import { notFound } from "next/navigation";
import { getProductAdmin, listCategoriesAdmin } from "@/lib/admin/services";
import { listMediaItems } from "@/lib/admin/media";
import { ProductForm } from "@/components/admin/ProductForm";

export const metadata = { title: "Ürünü düzenle" };

export default async function EditProductPage({ params }: { params: { id: string } }) {
  const [product, categories, media] = await Promise.all([getProductAdmin(params.id), listCategoriesAdmin(), listMediaItems()]);
  if (!product) notFound();
  return <ProductForm key={product.updatedAt} product={product} categories={categories.map((c) => ({ slug: c.slug, name: c.name }))} media={media} />;
}
