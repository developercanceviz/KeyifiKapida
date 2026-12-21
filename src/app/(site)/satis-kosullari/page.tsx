import type { Metadata } from "next";
import Link from "next/link";
import { FileText } from "lucide-react";
import { PageHeader } from "@/components/ui/primitives";
import { StatePanel } from "@/components/ui/StatePanel";
import { getSettings } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const { salesTerms } = await getSettings();
  return {
    title: "Satış ve Teslimat Koşulları",
    alternates: { canonical: "/satis-kosullari" },
    ...(salesTerms.sections.length ? {} : { robots: { index: false, follow: true } }),
  };
}

export default async function SalesTermsPage() {
  const terms = (await getSettings()).salesTerms;
  return (
    <>
      <PageHeader
        title="Satış ve Teslimat Koşulları"
        lead={terms.updated ? `Son güncelleme: ${terms.updated}` : undefined}
        crumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "Satış ve Teslimat Koşulları" }]}
      />
      {terms.sections.length > 0 ? (
        <div className="container-site section-y">
          <article className="mx-auto max-w-prose space-y-8">
            {terms.sections.map((s, i) => (
              <section key={i} id={`bolum-${i + 1}`} className="scroll-mt-28">
                <h2 className="font-display text-2xl text-forest-900">{s.heading}</h2>
                {s.body.map((p, j) => (
                  <p key={j} className="mt-3">
                    {p}
                  </p>
                ))}
              </section>
            ))}
          </article>
        </div>
      ) : (
        <StatePanel icon={FileText} title="Satış koşullarımız hazırlanıyor" text="Sipariş, teslimat ve iade ile ilgili sorularınız için bizimle iletişime geçebilirsiniz.">
          <Link href="/iletisim" className="btn-primary">
            İletişim Sayfası
          </Link>
        </StatePanel>
      )}
    </>
  );
}
