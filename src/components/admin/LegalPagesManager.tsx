"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ExternalLink, Save } from "lucide-react";
import { saveLegalPageAction } from "@/app/admin/actions";
import { CHECKOUT_DOCS, LEGAL_VARIABLES, type LegalSlug } from "@/lib/legal/pages";
import { SectionsEditor, cleanSections, type Section } from "./SectionsEditor";
import { Badge, Card, Field, TextInput, btn, useToast } from "./ui";

export interface LegalPageRow {
  slug: string;
  title: string;
  updatedLabel: string | null;
  sections: Section[];
  updatedAt: string | null;
}

export function LegalPagesManager({ pages }: { pages: LegalPageRow[] }) {
  const [slug, setSlug] = useState(pages[0].slug);
  const page = pages.find((p) => p.slug === slug)!;
  return (
    <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
      <nav aria-label="Yasal sayfalar" className="space-y-1">
        {pages.map((p) => (
          <button
            key={p.slug}
            type="button"
            onClick={() => setSlug(p.slug)}
            aria-current={p.slug === slug ? "page" : undefined}
            className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-semibold ${p.slug === slug ? "bg-forest-900 text-cream-50" : "bg-white text-forest-900 hover:bg-cream-100"}`}
          >
            {p.title}
            {p.sections.length ? <Badge tone="ok">Var</Badge> : <Badge tone="warn">Boş</Badge>}
          </button>
        ))}
      </nav>
      <Editor key={page.slug} page={page} />
    </div>
  );
}

function Editor({ page }: { page: LegalPageRow }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [label, setLabel] = useState(page.updatedLabel ?? "");
  const [sections, setSections] = useState<Section[]>(page.sections.length ? page.sections : [{ heading: "", body: [""] }]);
  const isContract = CHECKOUT_DOCS.includes(page.slug as LegalSlug);
  const save = () =>
    start(async () => {
      const r = await saveLegalPageAction(page.slug, { updatedLabel: label, sections: cleanSections(sections) });
      if (!r.ok) return toast("error", r.error);
      toast("ok", r.message ?? "Kaydedildi.");
      router.refresh();
    });
  return (
    <Card
      title={page.title}
      description={
        isContract
          ? "Sipariş sırasında müşteriye gösterilir ve onaylatılır. Onaylanan metin, aşağıdaki alanlar siparişin bilgileriyle doldurularak siparişle birlikte saklanır ve müşteriye e-postayla gönderilir. Bu metin eklenene kadar sitede sipariş alınmaz."
          : "Metin eklenene kadar sayfada “hazırlanıyor” yazar ve arama motorlarına kapalıdır."
      }
      actions={
        <a href={`/yasal/${page.slug}`} target="_blank" rel="noreferrer" className={btn.ghost}>
          <ExternalLink className="h-4 w-4" /> Sayfayı aç
        </a>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <Field label="Son güncelleme tarihi" hint="Sayfada gösterilir, örn. 21 Aralık 2026">
          {(id) => <TextInput id={id} value={label} maxLength={40} onChange={(e) => setLabel(e.target.value)} />}
        </Field>
        {isContract && (
          <details className="mt-4 rounded-lg border border-line bg-cream-50 p-3 text-sm">
            <summary className="cursor-pointer font-semibold text-forest-900">Otomatik doldurulan alanlar</summary>
            <p className="mt-2 text-ink-600">Metinde bu kodları kullanın; müşteriye gösterilirken ve saklanırken gerçek bilgilerle değiştirilir.</p>
            <ul className="mt-2 grid gap-1 sm:grid-cols-2">
              {LEGAL_VARIABLES.map((v) => (
                <li key={v.key}>
                  <code className="rounded bg-white px-1 text-xs">{`{{${v.key}}}`}</code> — {v.label}
                </li>
              ))}
            </ul>
          </details>
        )}
        <SectionsEditor value={sections} onChange={setSections} />
        <div className="mt-6 flex items-center gap-3">
          <button type="submit" className={btn.primary} disabled={pending}>
            <Save className="h-4 w-4" /> {pending ? "Kaydediliyor…" : "Kaydet"}
          </button>
          {page.updatedAt && <span className="text-xs text-ink-600">Son kayıt: {new Date(page.updatedAt).toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" })}</span>}
        </div>
      </form>
    </Card>
  );
}
