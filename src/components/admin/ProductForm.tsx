"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowLeft, Percent, Plus, Save, Trash2 } from "lucide-react";
import { dayInputFromIso, discountPercent, isoFromDayInput } from "@/lib/catalog/pricing";
import type { SerializedProduct } from "@/lib/admin/services";
import { saveProductAction } from "@/app/admin/actions";
import { ImagePicker, type MediaItem } from "./ImagePicker";
import { Card, Field, Select, TextArea, TextInput, Toggle, btn, useToast } from "./ui";

type Variant = { label: string; available: boolean; price: string; sale: string; saleStart: string; saleEnd: string; saleOpen: boolean };
const blankSale = { sale: "", saleStart: "", saleEnd: "", saleOpen: false };
const num = (s: string) => Number(s.replace(",", "."));

const COMMON_WEIGHTS = ["100 g", "250 g", "500 g", "1 kg"];

export function ProductForm({
  product,
  categories,
  media,
}: {
  product: SerializedProduct | null;
  categories: { slug: string; name: string }[];
  media: MediaItem[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [f, setF] = useState({
    name: product?.name ?? "",
    slug: product?.slug ?? "",
    category: product?.category ?? categories[0]?.slug ?? "",
    summary: product?.summary ?? "",
    kind: product?.kind ?? "",
    ingredients: product?.ingredients ?? "",
    allergens: product?.allergens ?? "",
    storage: product?.storage ?? "",
    status: product?.status ?? "ENQUIRY",
    featured: product?.featured ?? false,
    giftable: product?.giftable ?? false,
    freshRoasted: product?.freshRoasted ?? false,
    published: product?.published ?? true,
    isSample: product?.isSample ?? false,
    sortOrder: product?.sortOrder ?? 0,
  });
  const [variants, setVariants] = useState<Variant[]>(
    product?.variants.map((v) => ({
      label: v.label,
      available: v.available,
      price: v.priceTry != null ? String(v.priceTry) : "",
      sale: v.salePriceTry != null ? String(v.salePriceTry) : "",
      saleStart: dayInputFromIso(v.saleStartsAt),
      saleEnd: dayInputFromIso(v.saleEndsAt, true),
      saleOpen: v.salePriceTry != null,
    })) ?? [{ label: "250 g", available: true, price: "", ...blankSale }],
  );
  const [images, setImages] = useState(product?.images ?? []);
  const [errors, setErrors] = useState<string | null>(null);

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }));

  const save = () => {
    setErrors(null);
    const badPrice = variants.find((v) => v.price && !(Number(v.price.replace(",", ".")) > 0));
    if (badPrice) {
      setErrors(`“${badPrice.label}” için fiyat geçerli bir sayı olmalı.`);
      return;
    }
    const badSale = variants.find((v) => v.sale && !(num(v.sale) > 0 && v.price && num(v.sale) < num(v.price)));
    if (badSale) {
      setErrors(`“${badSale.label}” için indirimli fiyat, normal fiyattan düşük bir sayı olmalı.`);
      return;
    }
    const badDates = variants.find((v) => v.sale && v.saleStart && v.saleEnd && v.saleEnd < v.saleStart);
    if (badDates) {
      setErrors(`“${badDates.label}” için indirim bitiş günü başlangıçtan önce olamaz.`);
      return;
    }
    start(async () => {
      const r = await saveProductAction(
        {
          ...f,
          kind: f.kind || null,
          ingredients: f.ingredients || null,
          allergens: f.allergens || null,
          storage: f.storage || null,
          variants: variants
            .filter((v) => v.label.trim())
            .map((v) => ({
              label: v.label.trim(),
              available: v.available,
              priceTry: v.price ? num(v.price) : null,
              salePriceTry: v.sale ? num(v.sale) : null,
              saleStartsAt: v.sale ? isoFromDayInput(v.saleStart) : null,
              saleEndsAt: v.sale ? isoFromDayInput(v.saleEnd, true) : null,
            })),
          images,
        },
        product?.id,
      );
      if (!r.ok) {
        setErrors(r.error);
        toast("error", r.error);
        return;
      }
      toast("ok", r.message ?? "Kaydedildi.");
      if (!product) router.replace(`/admin/urunler/${r.data!.id}`);
      else router.refresh();
    });
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="pb-24"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/urunler" className="inline-flex items-center gap-1 text-sm text-ink-600 hover:text-forest-900">
            <ArrowLeft className="h-4 w-4" /> Ürünler
          </Link>
          <h1 className="mt-1 font-display text-[28px] font-semibold text-forest-900">{product ? product.name : "Yeni ürün"}</h1>
        </div>
        {product?.published && (
          <a href={`/urun/${product.slug}`} target="_blank" rel="noopener noreferrer" className={btn.secondary}>
            Sitede gör
          </a>
        )}
      </div>

      {errors && (
        <p role="alert" className="mb-4 rounded-lg bg-error/10 px-4 py-3 text-sm font-medium text-error">
          {errors}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <Card title="Temel bilgiler">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Ürün adı" className="md:col-span-2">
                {(id) => <TextInput id={id} value={f.name} onChange={(e) => set("name", e.target.value)} required minLength={2} maxLength={120} />}
              </Field>
              <Field label="Kategori">
                {(id) => (
                  <Select id={id} value={f.category} onChange={(e) => set("category", e.target.value)}>
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label="Çeşit (filtre)" hint="Örn. Antep fıstığı, Türk kahvesi, Lokum. Katalog filtresinde görünür.">
                {(id) => <TextInput id={id} value={f.kind} onChange={(e) => set("kind", e.target.value)} maxLength={60} />}
              </Field>
              <Field label="Kısa açıklama" className="md:col-span-2" hint="Ürün kartında ve ürün sayfasında görünür. Doğrulanmamış sağlık/menşe iddiası yazmayın.">
                {(id) => <TextArea id={id} value={f.summary} onChange={(e) => set("summary", e.target.value)} maxLength={600} />}
              </Field>
              <Field label="Bağlantı adı (URL)" hint={`Boş bırakılırsa addan üretilir. /urun/${f.slug || "…"}`}>
                {(id) => <TextInput id={id} value={f.slug} onChange={(e) => set("slug", e.target.value)} maxLength={80} />}
              </Field>
              <Field label="Sıra" hint="Küçük sayı önce gösterilir.">
                {(id) => <TextInput id={id} type="number" min={0} value={f.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value) || 0)} />}
              </Field>
            </div>
          </Card>

          <Card title="Gramaj ve fiyat" description="Fiyatı boş bırakırsanız sitede “Fiyat için iletişime geçin” yazar. Fiyatlar TL, KDV dahil girilmelidir. İndirim için % düğmesine basın: indirim süresince sitede, sepette ve siparişte indirimli fiyat kullanılır.">
            <div className="space-y-2">
              {variants.map((v, i) => (
                <div key={i} className="rounded-lg">
                <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto_auto] items-center gap-2">
                  <TextInput
                    value={v.label}
                    onChange={(e) => setVariants((l) => l.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                    placeholder="250 g"
                    aria-label={`Seçenek ${i + 1} gramaj`}
                    maxLength={40}
                  />
                  <div className="relative">
                    <TextInput
                      value={v.price}
                      inputMode="decimal"
                      onChange={(e) => setVariants((l) => l.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)))}
                      placeholder="Fiyat (boş = sorunuz)"
                      aria-label={`Seçenek ${i + 1} fiyat (TL)`}
                      className="pr-8"
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-ink-600">₺</span>
                  </div>
                  <label className="flex items-center gap-1.5 text-sm">
                    <input
                      type="checkbox"
                      checked={v.available}
                      onChange={(e) => setVariants((l) => l.map((x, j) => (j === i ? { ...x, available: e.target.checked } : x)))}
                      className="h-4 w-4 accent-forest-900"
                    />
                    Mevcut
                  </label>
                  <button
                    type="button"
                    className={`${btn.ghost} ${v.sale ? "text-gold-600" : ""}`}
                    onClick={() => setVariants((l) => l.map((x, j) => (j === i ? { ...x, saleOpen: !x.saleOpen } : x)))}
                    aria-expanded={v.saleOpen}
                    aria-label={`Seçenek ${i + 1} indirim`}
                    title="İndirim"
                  >
                    <Percent className="h-4 w-4" />
                  </button>
                  <button type="button" className={`${btn.ghost} text-error`} onClick={() => setVariants((l) => l.filter((_, j) => j !== i))} aria-label={`Seçenek ${i + 1} sil`}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                {v.saleOpen && (
                  <SaleRow v={v} i={i} onChange={(patch) => setVariants((l) => l.map((x, j) => (j === i ? { ...x, ...patch } : x)))} />
                )}
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={btn.secondary} onClick={() => setVariants((l) => [...l, { label: "", available: true, price: "", ...blankSale }])}>
                <Plus className="h-4 w-4" /> Seçenek ekle
              </button>
              {COMMON_WEIGHTS.filter((w) => !variants.some((v) => v.label === w)).map((w) => (
                <button key={w} type="button" className={btn.ghost} onClick={() => setVariants((l) => [...l, { label: w, available: true, price: "", ...blankSale }])}>
                  + {w}
                </button>
              ))}
            </div>
          </Card>

          <Card title="Görseller">
            <ImagePicker value={images} onChange={(v) => setImages(v.map((m) => ({ src: m.src, alt: m.alt, type: m.type ?? "image", poster: m.poster ?? null })))} media={media} max={12} label="Görseller ve videolar" allowVideo />
          </Card>

          <Card title="Ürün bilgileri" description="Yalnızca etiket veya tedarikçi bilgisiyle doğrulanmış bilgileri girin. Hepsi boşsa sitede “içerik ve alerjen bilgisi henüz eklenmedi, WhatsApp’tan sorun” notu görünür.">
            <div className="grid gap-4">
              <Field label="İçindekiler">{(id) => <TextArea id={id} value={f.ingredients} onChange={(e) => set("ingredients", e.target.value)} maxLength={2000} />}</Field>
              <Field label="Alerjen bilgisi" hint="Örn. “Fıstık içerir. Fındık, süt ve susam işlenen tesiste paketlenmiştir.”">
                {(id) => <TextArea id={id} value={f.allergens} onChange={(e) => set("allergens", e.target.value)} maxLength={1000} />}
              </Field>
              <Field label="Saklama koşulları">{(id) => <TextArea id={id} value={f.storage} onChange={(e) => set("storage", e.target.value)} maxLength={600} />}</Field>
            </div>
          </Card>
        </div>

        <div className="min-w-0 space-y-6">
          <Card title="Durum">
            <div className="space-y-4">
              <Field label="Satış durumu">
                {(id) => (
                  <Select id={id} value={f.status} onChange={(e) => set("status", e.target.value as typeof f.status)}>
                    <option value="AVAILABLE">Mevcut</option>
                    <option value="ENQUIRY">Fiyat / stok sorulur</option>
                    <option value="UNAVAILABLE">Şu anda mevcut değil</option>
                  </Select>
                )}
              </Field>
              <Toggle checked={f.published} onChange={(v) => set("published", v)} label="Sitede yayınla" hint="Kapalıysa ürün sitede görünmez." />
              <Toggle checked={f.featured} onChange={(v) => set("featured", v)} label="Çok satan" hint="Üründe “Çok satan” etiketi çıkar ve ana sayfadaki “Çok Satanlar” bölümünde ve aramadaki “Çok satanlar” listesinde gösterilir (en fazla 8)." />
              <Toggle checked={f.giftable} onChange={(v) => set("giftable", v)} label="Hediyelik" hint="Ürün “Hediye ve Özel Gün” sayfasında listelenir." />
              <Toggle checked={f.freshRoasted} onChange={(v) => set("freshRoasted", v)} label="Taze kavrulmuş" hint="Dükkânda kavruluyorsa açın; ana sayfadaki “Taze kavrulmuş” bölümünde gösterilir." />
              <Toggle checked={f.isSample} onChange={(v) => set("isSample", v)} label="Örnek veri" hint="Bilgiler mağazayla doğrulandığında kapatın." />
            </div>
          </Card>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:left-64">
        <div className="mx-auto flex max-w-6xl items-center justify-end gap-3">
          <Link href="/admin/urunler" className={btn.secondary}>
            Vazgeç
          </Link>
          <button type="submit" className={btn.primary} disabled={pending}>
            <Save className="h-4 w-4" /> {pending ? "Kaydediliyor…" : "Kaydet"}
          </button>
        </div>
      </div>
    </form>
  );
}

/** Sale price + optional first/last day (Konya time) for one gram option. */
function SaleRow({ v, i, onChange }: { v: Variant; i: number; onChange: (patch: Partial<Variant>) => void }) {
  const pct = v.sale && v.price && num(v.sale) > 0 && num(v.sale) < num(v.price) ? discountPercent(num(v.sale), num(v.price)) : null;
  return (
    <div className="mb-2 mt-2 grid gap-2 rounded-lg border border-gold-400/40 bg-gold-200/20 p-3 sm:grid-cols-3">
      <label className="text-xs font-semibold text-ink-900">
        İndirimli fiyat {pct != null && <span className="font-bold text-gold-600">(%{pct} indirim)</span>}
        <div className="relative mt-1">
          <TextInput value={v.sale} inputMode="decimal" onChange={(e) => onChange({ sale: e.target.value })} placeholder="Boş = indirim yok" aria-label={`Seçenek ${i + 1} indirimli fiyat (TL)`} className="pr-8" />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-ink-600">₺</span>
        </div>
      </label>
      <label className="text-xs font-semibold text-ink-900">
        İlk gün <span className="font-normal text-ink-600">(boş = hemen)</span>
        <TextInput type="date" value={v.saleStart} onChange={(e) => onChange({ saleStart: e.target.value })} aria-label={`Seçenek ${i + 1} indirim ilk gün`} className="mt-1" />
      </label>
      <label className="text-xs font-semibold text-ink-900">
        Son gün <span className="font-normal text-ink-600">(boş = süresiz)</span>
        <TextInput type="date" value={v.saleEnd} onChange={(e) => onChange({ saleEnd: e.target.value })} aria-label={`Seçenek ${i + 1} indirim son gün`} className="mt-1" />
      </label>
      {v.sale && (
        <button type="button" className={`${btn.ghost} justify-self-start text-sm sm:col-span-3`} onClick={() => onChange({ sale: "", saleStart: "", saleEnd: "" })}>
          İndirimi kaldır
        </button>
      )}
    </div>
  );
}
