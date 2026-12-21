import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/primitives";
import { FavoritesView } from "@/components/favorites/FavoritesView";

export const metadata: Metadata = { title: "Favorilerim", robots: { index: false, follow: false } };

export default function FavoritesPage() {
  return (
    <>
      <PageHeader title="Favorilerim" crumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "Favorilerim" }]} />
      <div className="container-site py-10 lg:py-14">
        <FavoritesView />
      </div>
    </>
  );
}
