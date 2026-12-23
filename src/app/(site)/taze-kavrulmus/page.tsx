import type { Metadata } from "next";
import { CollectionPage } from "@/components/catalog/CollectionPage";
import { getCategories, getProducts } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Taze Kavrulmuş",
  description: "Konya Karatay’daki dükkânımızda kavurduğumuz kuruyemişler.",
  alternates: { canonical: "/taze-kavrulmus" },
};

/** Products marked “Taze kavrulmuş” in the admin; title/text from Mağaza Bilgileri → Ana sayfa. */
export default async function RoastedPage() {
  const [all, cats, settings] = await Promise.all([getProducts(), getCategories(), getSettings()]);
  const products = all.filter((p) => p.freshRoasted && p.status !== "unavailable");
  return (
    <CollectionPage
      title={settings.roasted.title ?? "Taze Kavrulmuş"}
      lead={settings.roasted.text ?? "Dükkânımızda kendi kavurduğumuz kuruyemişler."}
      products={products}
      categories={cats}
      empty={{ title: "Henüz ürün seçilmedi", text: "Taze kavrulmuş ürünler yakında burada olacak." }}
    />
  );
}
