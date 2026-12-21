import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FileText } from "lucide-react";
import { PageHeader } from "@/components/ui/primitives";
import { StatePanel } from "@/components/ui/StatePanel";
import { LEGAL_PAGES, isLegalSlug, renderLegal } from "@/lib/legal/pages";
import { getLegalPage } from "@/lib/legal/service";
import { getSettings } from "@/lib/settings";

export const revalidate = 300;
export const generateStaticParams = () => LEGAL_PAGES.map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const page = await getLegalPage(params.slug);
  if (!page) return {};
  return {
    title: page.title,
    alternates: { canonical: `/yasal/${page.slug}` },
    // Not indexed until the shop's approved text is added.
    ...(page.sections.length ? {} : { robots: { index: false, follow: true } }),
  };
}

export default async function LegalPage({ params }: { params: { slug: string } }) {
  if (!isLegalSlug(params.slug)) notFound();
  const [page, settings] = await Promise.all([getLegalPage(params.slug), getSettings()]);
  if (!page) notFound();
  // Public view: seller fields filled in, order-specific fields shown as "—".
  const sections = renderLegal(page.sections, {
    SATICI_UNVAN: settings.seller.name ?? "",
    SATICI_ADRES: settings.seller.address ?? "",
    SATICI_TELEFON: settings.phone?.display ?? settings.whatsappDisplay,
    SATICI_EPOSTA: settings.seller.email ?? "",
    SATICI_VERGI: [settings.seller.taxOffice, settings.seller.taxNumber].filter(Boolean).join(" / "),
    SATICI_ODA_SICIL: settings.seller.chamberRegistryNo ?? "",
    SATICI_GIDA_KAYIT: settings.seller.foodRegistrationNo ?? "",
  });
  return (
    <>
      <PageHeader
        title={page.title}
        lead={page.updatedLabel ? `Son güncelleme: ${page.updatedLabel}` : undefined}
        crumbs={[{ label: "Ana Sayfa", href: "/" }, { label: page.title }]}
      />
      {sections.length ? (
        <div className="container-site section-y grid gap-10 lg:grid-cols-[240px_1fr]">
          <nav aria-label="Yasal sayfalar" className="hidden lg:block">
            <ul className="sticky top-28 space-y-1 text-sm">
              {LEGAL_PAGES.map((p) => (
                <li key={p.slug}>
                  <Link
                    href={`/yasal/${p.slug}`}
                    aria-current={p.slug === page.slug ? "page" : undefined}
                    className={`flex min-h-[40px] items-center rounded-md px-3 ${p.slug === page.slug ? "bg-forest-900 font-semibold text-cream-50" : "text-forest-900 hover:bg-cream-100"}`}
                  >
                    {p.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <article className="max-w-prose space-y-8">
            {sections.map((s, i) => (
              <section key={i} id={`bolum-${i + 1}`} className="scroll-mt-28">
                {s.heading && <h2 className="font-display text-2xl text-forest-900">{s.heading}</h2>}
                {s.body.map((p, j) => (
                  <p key={j} className="mt-3 whitespace-pre-line">
                    {p}
                  </p>
                ))}
              </section>
            ))}
          </article>
        </div>
      ) : (
        <StatePanel icon={FileText} title={`${page.title} hazırlanıyor`} text="Bu metin yakında yayımlanacak. Sorularınız için bizimle iletişime geçebilirsiniz.">
          <Link href="/iletisim" className="btn-primary">
            İletişim Sayfası
          </Link>
        </StatePanel>
      )}
    </>
  );
}
