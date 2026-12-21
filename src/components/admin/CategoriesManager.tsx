"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { deleteCategoryAction, saveCategoryAction } from "@/app/admin/actions";
import { categoryIcons } from "@/components/ui/primitives";
import { CATEGORY_ICONS, type CategoryIcon } from "@/lib/catalog/types";
import { SingleImagePicker, type MediaItem } from "./ImagePicker";
import { Badge, Card, Field, TextArea, TextInput, Toggle, btn, confirmDanger, useToast } from "./ui";

interface Cat {
  id: string;
  slug: string;
  name: string;
  intro: string;
  icon: string;
  image: { src: string; alt: string } | null;
  sortOrder: number;
  isActive: boolean;
  showOnHome: boolean;
  productCount: number;
}

const ICON_LABEL: Record<CategoryIcon, string> = { nut: "Kuruyemiş", coffee: "Kahve", dessert: "Tatlı", leaf: "Yaprak", cookie: "Çikolata", candy: "Şeker" };

export function CategoriesManager({ categories, media }: { categories: Cat[]; media: MediaItem[] }) {
  const [editing, setEditing] = useState<Cat | "new" | null>(null);
  const router = useRouter();
  const toast = useToast();
  const [, start] = useTransition();

  return (
    <div className="space-y-6">
      {editing && <CategoryEditor key={editing === "new" ? "new" : editing.id} cat={editing === "new" ? null : editing} media={media} nextOrder={categories.length} onDone={() => setEditing(null)} />}

      <Card
        title={`${categories.length} kategori`}
        actions={
          !editing && (
            <button type="button" className={btn.primary} onClick={() => setEditing("new")}>
              <Plus className="h-4 w-4" /> Yeni kategori
            </button>
          )
        }
      >
        <ul className="divide-y divide-line">
          {categories.map((c) => {
            const Icon = categoryIcons[(CATEGORY_ICONS.includes(c.icon as CategoryIcon) ? c.icon : "nut") as CategoryIcon];
            return (
              <li key={c.id} className="flex items-center gap-3 py-3">
                <span className="relative flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-forest-900">
                  {c.image ? <Image src={c.image.src} alt="" fill sizes="80px" className="object-cover" /> : <Icon className="h-6 w-6 text-gold-400" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-forest-900">
                    {c.name} {!c.isActive && <Badge>Gizli</Badge>} {c.isActive && c.showOnHome && <Badge tone="ok">Ana sayfada</Badge>}
                  </p>
                  <p className="truncate text-xs text-ink-600">
                    /kategori/{c.slug} · {c.productCount} ürün · sıra {c.sortOrder}
                  </p>
                </div>
                <button type="button" className={btn.ghost} onClick={() => setEditing(c)} aria-label={`${c.name} düzenle`}>
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  className={`${btn.ghost} text-error`}
                  aria-label={`${c.name} sil`}
                  onClick={() =>
                    confirmDanger(`“${c.name}” kategorisi silinsin mi?`) &&
                    start(async () => {
                      const r = await deleteCategoryAction(c.id);
                      if (r.ok) {
                        toast("ok", "Kategori silindi.");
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
      </Card>
    </div>
  );
}

function CategoryEditor({ cat, media, nextOrder, onDone }: { cat: Cat | null; media: MediaItem[]; nextOrder: number; onDone: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [f, setF] = useState({
    name: cat?.name ?? "",
    slug: cat?.slug ?? "",
    intro: cat?.intro ?? "",
    icon: (cat?.icon ?? "nut") as CategoryIcon,
    image: cat?.image ?? null,
    sortOrder: cat?.sortOrder ?? nextOrder,
    isActive: cat?.isActive ?? true,
    showOnHome: cat?.showOnHome ?? true,
  });

  return (
    <Card title={cat ? `“${cat.name}” düzenle` : "Yeni kategori"}>
      <form
        className="grid gap-4 md:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await saveCategoryAction(f, cat?.id);
            if (!r.ok) return toast("error", r.error);
            toast("ok", r.message ?? "Kaydedildi.");
            onDone();
            router.refresh();
          });
        }}
      >
        <Field label="Ad">{(id) => <TextInput id={id} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required minLength={2} maxLength={60} />}</Field>
        <Field label="Bağlantı adı" hint="Değiştirirseniz eski bağlantı çalışmaz.">
          {(id) => <TextInput id={id} value={f.slug} onChange={(e) => setF({ ...f, slug: e.target.value })} maxLength={60} />}
        </Field>
        <Field label="Kısa tanıtım" className="md:col-span-2">
          {(id) => <TextArea id={id} value={f.intro} onChange={(e) => setF({ ...f, intro: e.target.value })} maxLength={300} />}
        </Field>
        <fieldset className="md:col-span-2">
          <legend className="mb-1.5 text-sm font-semibold">Simge (görsel yoksa gösterilir)</legend>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_ICONS.map((ic) => {
              const Icon = categoryIcons[ic];
              return (
                <button
                  key={ic}
                  type="button"
                  aria-pressed={f.icon === ic}
                  onClick={() => setF({ ...f, icon: ic })}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${f.icon === ic ? "border-forest-900 bg-forest-900 text-cream-50" : "border-line"}`}
                >
                  <Icon className="h-4 w-4" /> {ICON_LABEL[ic]}
                </button>
              );
            })}
          </div>
        </fieldset>
        <div className="md:col-span-2">
          <SingleImagePicker value={f.image} onChange={(image) => setF({ ...f, image })} media={media} label="Kategori görseli" />
        </div>
        <Field label="Sıra">{(id) => <TextInput id={id} type="number" min={0} value={f.sortOrder} onChange={(e) => setF({ ...f, sortOrder: Number(e.target.value) || 0 })} />}</Field>
        <div className="flex flex-col justify-end gap-3 pb-2">
          <Toggle checked={f.isActive} onChange={(v) => setF({ ...f, isActive: v })} label="Sitede göster" />
          <Toggle checked={f.showOnHome} onChange={(v) => setF({ ...f, showOnHome: v })} label="Ana sayfada ürün bölümü göster" />
        </div>
        <p className="text-xs text-ink-600 md:col-span-2">Ana sayfa bölümleri “Sıra” değerine göre dizilir; her bölümde önce öne çıkan ürünler, en fazla 3 ürün gösterilir.</p>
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
