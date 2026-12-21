import Link from "next/link";
import { FileText } from "lucide-react";
import { PageHeader } from "@/components/ui/primitives";
import { StatePanel } from "@/components/ui/StatePanel";
import type { Metadata as M } from "next";
import { getSettings } from "@/lib/settings";

export async function generateMetadata(): Promise<M> {
  const { privacy } = await getSettings();
  return {
    title: "Gizlilik Politikası",
    alternates: { canonical: "/gizlilik-politikasi" },
    // Not indexed until owner/legal-approved text is supplied.
    ...(privacy.sections.length ? {} : { robots: { index: false, follow: true } }),
  };
}

export default async function PrivacyPage() {
  const privacyPolicy = (await getSettings()).privacy;
  const hasText = privacyPolicy.sections.length > 0;
  return (
    <>
      <PageHeader
        title="Gizlilik Politikası"
        lead={privacyPolicy.updated ? `Son güncelleme: ${privacyPolicy.updated}` : undefined}
        crumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "Gizlilik Politikası" }]}
      />
      {hasText ? (
        <div className="container-site section-y grid gap-10 lg:grid-cols-[240px_1fr]">
          <nav aria-label="İçindekiler" className="hidden lg:block">
            <ol className="sticky top-28 space-y-1 text-sm">
              {privacyPolicy.sections.map((s, i) => (
                <li key={i}>
                  <a href={`#bolum-${i + 1}`} className="flex min-h-[40px] items-center rounded-md px-3 text-forest-900 hover:bg-cream-100">
                    {s.heading}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <article className="max-w-prose space-y-8">
            {privacyPolicy.sections.map((s, i) => (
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
        <StatePanel icon={FileText} title="Gizlilik politikamız hazırlanıyor" text="Kişisel verilerinizle ilgili sorularınız için bizimle iletişime geçebilirsiniz.">
          <Link href="/iletisim" className="btn-primary">
            İletişim Sayfası
          </Link>
        </StatePanel>
      )}
    </>
  );
}
