import Link from "next/link";
import { Compass } from "lucide-react";
import { StatePanel } from "@/components/ui/StatePanel";
import { SearchBox } from "@/components/search/SearchBox";
import { SiteChrome } from "@/components/layout/SiteChrome";

export default function NotFound() {
  return (
    <SiteChrome>
      <div className="paper">
        <StatePanel as="h1" icon={Compass} title="Bu sayfayı bulamadık" text="Aradığınız sayfa ya da ürün taşınmış veya kaldırılmış olabilir.">
          <Link href="/" className="btn-primary">
            Ana Sayfaya Dön
          </Link>
          <Link href="/urunler" className="btn-secondary">
            Ürünleri Keşfet
          </Link>
        </StatePanel>
        <div className="container-site max-w-md pb-16">
          <SearchBox />
        </div>
      </div>
    </SiteChrome>
  );
}
