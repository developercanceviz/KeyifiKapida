"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { deleteFaqAction, saveFaqAction } from "@/app/admin/actions";
import { Badge, Card, Field, Select, TextArea, TextInput, Toggle, btn, confirmDanger, useToast } from "./ui";

type GroupKey = "siparis" | "urunler" | "teslimat" | "magaza";
interface Faq {
  id: string;
  groupKey: string;
  question: string;
  answer: string;
  approved: boolean;
  sortOrder: number;
}

export function FaqManager({ items, groups }: { items: Faq[]; groups: { id: string; title: string }[] }) {
  const [editing, setEditing] = useState<Faq | "new" | null>(null);
  const router = useRouter();
  const toast = useToast();
  const [, start] = useTransition();

  const act = (fn: () => Promise<{ ok: boolean; error?: string }>, ok: string) =>
    start(async () => {
      const r = await fn();
      if (r.ok) {
        toast("ok", ok);
        router.refresh();
      } else toast("error", r.error ?? "Hata");
    });

  return (
    <div className="space-y-6">
      {editing && <FaqEditor key={editing === "new" ? "new" : editing.id} item={editing === "new" ? null : editing} groups={groups} nextOrder={items.length} onDone={() => setEditing(null)} />}
      {!editing && (
        <button type="button" className={btn.primary} onClick={() => setEditing("new")}>
          <Plus className="h-4 w-4" /> Yeni soru
        </button>
      )}
      {groups.map((g) => {
        const list = items.filter((i) => i.groupKey === g.id);
        return (
          <Card key={g.id} title={g.title} description={`${list.length} soru`}>
            {list.length === 0 ? (
              <p className="text-sm text-ink-600">Bu grupta soru yok.</p>
            ) : (
              <ul className="divide-y divide-line">
                {list.map((i) => (
                  <li key={i.id} className="flex items-start gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-forest-900">
                        {i.question} {i.approved ? <Badge tone="ok">Yayında</Badge> : <Badge tone="warn">Onay bekliyor</Badge>}
                      </p>
                      <p className="mt-1 line-clamp-2 text-sm text-ink-600">{i.answer}</p>
                    </div>
                    {!i.approved && (
                      <button
                        type="button"
                        className={btn.secondary}
                        onClick={() => act(() => saveFaqAction({ ...i, groupKey: i.groupKey as GroupKey, approved: true }, i.id), "Cevap onaylandı ve yayında.")}
                      >
                        Onayla
                      </button>
                    )}
                    <button type="button" className={btn.ghost} onClick={() => setEditing(i)} aria-label="Düzenle">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button type="button" className={`${btn.ghost} text-error`} aria-label="Sil" onClick={() => confirmDanger("Bu soru silinsin mi?") && act(() => deleteFaqAction(i.id), "Soru silindi.")}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        );
      })}
    </div>
  );
}

function FaqEditor({ item, groups, nextOrder, onDone }: { item: Faq | null; groups: { id: string; title: string }[]; nextOrder: number; onDone: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [f, setF] = useState({
    groupKey: (item?.groupKey ?? "siparis") as GroupKey,
    question: item?.question ?? "",
    answer: item?.answer ?? "",
    approved: item?.approved ?? false,
    sortOrder: item?.sortOrder ?? nextOrder,
  });
  return (
    <Card title={item ? "Soruyu düzenle" : "Yeni soru"}>
      <form
        className="grid gap-4 md:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await saveFaqAction(f, item?.id);
            if (!r.ok) return toast("error", r.error);
            toast("ok", r.message ?? "Kaydedildi.");
            onDone();
            router.refresh();
          });
        }}
      >
        <Field label="Grup">
          {(id) => (
            <Select id={id} value={f.groupKey} onChange={(e) => setF({ ...f, groupKey: e.target.value as GroupKey })}>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Sıra">{(id) => <TextInput id={id} type="number" min={0} value={f.sortOrder} onChange={(e) => setF({ ...f, sortOrder: Number(e.target.value) || 0 })} />}</Field>
        <Field label="Soru" className="md:col-span-2">
          {(id) => <TextInput id={id} value={f.question} onChange={(e) => setF({ ...f, question: e.target.value })} required minLength={5} maxLength={300} />}
        </Field>
        <Field label="Cevap" className="md:col-span-2" hint="Teslimat, ödeme ve saat bilgilerini yalnızca mağazayla doğruladıktan sonra yazın.">
          {(id) => <TextArea id={id} rows={5} value={f.answer} onChange={(e) => setF({ ...f, answer: e.target.value })} required maxLength={2000} />}
        </Field>
        <div className="md:col-span-2">
          <Toggle checked={f.approved} onChange={(v) => setF({ ...f, approved: v })} label="Onaylandı — sitede göster" hint="Kapalıysa cevap taslak olarak kalır ve sitede görünmez." />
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
