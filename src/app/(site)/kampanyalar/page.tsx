import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, Instagram, Tag } from "lucide-react";
import { PageHeader } from "@/components/ui/primitives";
import { StatePanel } from "@/components/ui/StatePanel";
import { getActiveCampaigns, getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Kampanyalar",
  description: "Keyf-i Kuruyemiş güncel kampanyaları.",
  alternates: { canonical: "/kampanyalar" },
};
export const revalidate = 3600;

const fmt = (iso: Date) => new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));

export default async function CampaignsPage() {
  const [active, settings] = await Promise.all([getActiveCampaigns(), getSettings()]);

  return (
    <>
      <PageHeader title="Kampanyalar" lead="Güncel fırsatları burada bulabilirsiniz." crumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "Kampanyalar" }]} />
      <div className="container-site py-10 lg:py-14">
        {active.length === 0 ? (
          <StatePanel
            icon={Tag}
            title="Şu anda aktif kampanya yok"
            text="Yeni fırsatlar yayınlanana kadar ürünlerimizi inceleyebilir veya duyurular için Instagram hesabımızı takip edebilirsiniz."
          >
            <Link href="/urunler" className="btn-primary">
              Ürünleri Keşfet
            </Link>
            <a href={settings.instagram.url} target="_blank" rel="noopener noreferrer" className="btn-secondary">
              <Instagram aria-hidden="true" className="h-4 w-4" />
              Instagram’da Takip Et
            </a>
          </StatePanel>
        ) : (
          <ul className="grid gap-6 md:grid-cols-2">
            {active.map((c) => (
              <li key={c.slug} className="rounded-panel border border-line bg-white p-6">
                <h2 className="font-display text-2xl text-forest-900">{c.title}</h2>
                <p className="mt-2 flex items-center gap-2 text-sm font-medium text-ink-600">
                  <CalendarDays aria-hidden="true" className="h-4 w-4 text-gold-600" />
                  {fmt(c.startsAt)} – {fmt(c.endsAt)}
                </p>
                <p className="mt-3">{c.description}</p>
                <p className="mt-3 text-sm text-ink-600">
                  <strong className="text-ink-900">Koşullar:</strong> {c.terms}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
