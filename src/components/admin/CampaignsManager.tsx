"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { deleteCampaignAction, saveCampaignAction } from "@/app/admin/actions";
import { Badge, Card, Field, TextArea, TextInput, Toggle, btn, confirmDanger, useToast } from "./ui";

interface Camp {
  id: string;
  slug: string;
  title: string;
  description: string;
  terms: string;
  startsAt: string;
  endsAt: string;
  published: boolean;
}

const toLocal = (iso: string) => {
  const d = new Date(iso);
  const off = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - off).toISOString().slice(0, 16);
};
const fmt = (iso: string) => new Date(iso).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" });

function phase(c: Camp): { label: string; tone: "ok" | "neutral" | "warn" } {
  const now = Date.now();
  if (!c.published) return { label: "Taslak", tone: "neutral" };
  if (new Date(c.startsAt).getTime() > now) return { label: "Planlandı", tone: "warn" };
  if (new Date(c.endsAt).getTime() < now) return { label: "Sona erdi", tone: "neutral" };
  return { label: "Yayında", tone: "ok" };
}

export function CampaignsManager({ campaigns }: { campaigns: Camp[] }) {
  const [editing, setEditing] = useState<Camp | "new" | null>(null);
  const router = useRouter();
  const toast = useToast();
  const [, start] = useTransition();

  return (
    <div className="space-y-6">
      {editing && <CampaignEditor key={editing === "new" ? "new" : editing.id} c={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
      <Card
        title="Kampanyalar"
        description="Kampanya sayfası yalnızca yayında ve tarihi geçerli kampanyaları gösterir; bitiş tarihinde otomatik kalkar."
        actions={
          !editing && (
            <button type="button" className={btn.primary} onClick={() => setEditing("new")}>
              <Plus className="h-4 w-4" /> Yeni kampanya
            </button>
          )
        }
      >
        {campaigns.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-600">Henüz kampanya yok. Sitede “Şu anda aktif kampanya bulunmuyor” mesajı gösteriliyor.</p>
        ) : (
          <ul className="divide-y divide-line">
            {campaigns.map((c) => {
              const p = phase(c);
              return (
                <li key={c.id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-forest-900">
                      {c.title} <Badge tone={p.tone}>{p.label}</Badge>
                    </p>
                    <p className="text-xs text-ink-600">
                      {fmt(c.startsAt)} – {fmt(c.endsAt)}
                    </p>
                  </div>
                  <button type="button" className={btn.ghost} onClick={() => setEditing(c)} aria-label={`${c.title} düzenle`}>
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className={`${btn.ghost} text-error`}
                    aria-label={`${c.title} sil`}
                    onClick={() =>
                      confirmDanger(`“${c.title}” silinsin mi?`) &&
                      start(async () => {
                        const r = await deleteCampaignAction(c.id);
                        if (r.ok) {
                          toast("ok", "Kampanya silindi.");
                          router.refresh();
                        } else toast("error", r.error);
                      })
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}

function CampaignEditor({ c, onDone }: { c: Camp | null; onDone: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const now = new Date().toISOString();
  const week = new Date(Date.now() + 7 * 86400000).toISOString();
  const [f, setF] = useState({
    title: c?.title ?? "",
    slug: c?.slug ?? "",
    description: c?.description ?? "",
    terms: c?.terms ?? "",
    startsAt: toLocal(c?.startsAt ?? now),
    endsAt: toLocal(c?.endsAt ?? week),
    published: c?.published ?? true,
  });
  return (
    <Card title={c ? `“${c.title}” düzenle` : "Yeni kampanya"}>
      <form
        className="grid gap-4 md:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await saveCampaignAction({ ...f, startsAt: new Date(f.startsAt).toISOString(), endsAt: new Date(f.endsAt).toISOString() }, c?.id);
            if (!r.ok) return toast("error", r.error);
            toast("ok", r.message ?? "Kaydedildi.");
            onDone();
            router.refresh();
          });
        }}
      >
        <Field label="Başlık" className="md:col-span-2">
          {(id) => <TextInput id={id} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required minLength={3} maxLength={120} />}
        </Field>
        <Field label="Açıklama" className="md:col-span-2">
          {(id) => <TextArea id={id} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} required maxLength={1000} />}
        </Field>
        <Field label="Koşullar" className="md:col-span-2" hint="Hangi ürünler, en az miktar, stokla sınırlı mı vb. Sitede açıkça gösterilir.">
          {(id) => <TextArea id={id} value={f.terms} onChange={(e) => setF({ ...f, terms: e.target.value })} required maxLength={1500} />}
        </Field>
        <Field label="Başlangıç">{(id) => <TextInput id={id} type="datetime-local" value={f.startsAt} onChange={(e) => setF({ ...f, startsAt: e.target.value })} required />}</Field>
        <Field label="Bitiş">{(id) => <TextInput id={id} type="datetime-local" value={f.endsAt} onChange={(e) => setF({ ...f, endsAt: e.target.value })} required />}</Field>
        <div className="md:col-span-2">
          <Toggle checked={f.published} onChange={(v) => setF({ ...f, published: v })} label="Yayınla" hint="Kapalıysa tarihler gelse de görünmez." />
        </div>
        <div className="flex gap-2 md:col-span-2">
          <button type="submit" className={btn.primary} disabled={pending}>
            {pending ? "Kaydediliyor…" : "Kaydet"}
          </button>
          <button type="button" className={btn.secondary} onClick={onDone}>
            Vazgeç
          </button>
        </div>
      </form>
    </Card>
  );
}
