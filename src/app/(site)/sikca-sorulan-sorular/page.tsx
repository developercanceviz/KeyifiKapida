import type { Metadata } from "next";
import { Accordion } from "@/components/faq/Accordion";
import { PageHeader } from "@/components/ui/primitives";
import { getFaqGroups, getSettings } from "@/lib/settings";
import { showSampleBadges } from "@/lib/site";
import { GENERIC_MESSAGE, whatsappUrl } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";

export const metadata: Metadata = {
  title: "Sıkça Sorulan Sorular",
  description: "Keyf-i Kuruyemiş’ten WhatsApp ile sipariş, ürün bilgileri ve mağaza hakkında sık sorulan sorular.",
  alternates: { canonical: "/sikca-sorulan-sorular" },
};

export default async function FaqPage() {
  // Drafts are visible only in development/review builds, clearly marked.
  const showDrafts = showSampleBadges();
  const [groups, settings] = await Promise.all([getFaqGroups(showDrafts), getSettings()]);

  return (
    <>
      <PageHeader title="Sıkça Sorulan Sorular" lead="Merak ettiklerinizin yanıtlarını burada bulabilirsiniz." crumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "Sıkça Sorulan Sorular" }]} />
      <div className="container-site section-y grid gap-10 lg:grid-cols-[220px_1fr]">
        <nav aria-label="Konular" className="hidden lg:block">
          <ul className="sticky top-28 space-y-1">
            {groups.map((g) => (
              <li key={g.id}>
                <a href={`#${g.id}`} className="flex min-h-[44px] items-center rounded-md px-3 font-medium text-forest-900 hover:bg-cream-100">
                  {g.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="space-y-10">
          {groups.map((g) => (
            <section key={g.id} id={g.id} aria-labelledby={`${g.id}-t`} className="scroll-mt-28">
              <h2 id={`${g.id}-t`} className="mb-4 font-display text-2xl text-forest-900">
                {g.title}
              </h2>
              <Accordion items={g.items} draftNote="Taslak — onay bekliyor" />
            </section>
          ))}
          <section className="rounded-panel bg-forest-950 p-6 text-cream-50 on-dark md:p-8">
            <h2 className="font-display text-2xl text-white">Sorunuzun yanıtını bulamadınız mı?</h2>
            <p className="mt-2 text-cream-100/85">Ürünler, gramajlar veya mağaza ziyareti hakkında WhatsApp’tan doğrudan bilgi alabilirsiniz.</p>
            <a href={whatsappUrl(settings.whatsappNumber, GENERIC_MESSAGE)} target="_blank" rel="noopener noreferrer" className="btn-gold mt-5">
              <WhatsAppIcon className="h-6 w-6" />
              WhatsApp’tan Sor
            </a>
          </section>
        </div>
      </div>
    </>
  );
}
