"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { ExternalLink, Package, Pencil, Search, Star, Trash2, Flame, Gift } from "lucide-react";
import type { SerializedProduct } from "@/lib/admin/services";
import { deleteProductAction, quickProductAction } from "@/app/admin/actions";
import { normalizeTr } from "@/lib/utils";
import { Badge, btn, confirmDanger, useToast } from "./ui";

const STATUS_LABEL = { AVAILABLE: "Mevcut", ENQUIRY: "Fiyat sorulur", UNAVAILABLE: "Tükendi" } as const;

export function ProductsTable({
  products,
  categories,
  initialSampleOnly,
}: {
  products: SerializedProduct[];
  categories: { slug: string; name: string }[];
  initialSampleOnly?: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [status, setStatus] = useState("");
  const [sampleOnly, setSampleOnly] = useState(!!initialSampleOnly);
  const [giftOnly, setGiftOnly] = useState(false);

  const list = useMemo(() => {
    const n = normalizeTr(q);
    return products.filter(
      (p) =>
        (!n || normalizeTr(`${p.name} ${p.slug} ${p.kind ?? ""}`).includes(n)) &&
        (!cat || p.category === cat) &&
        (!status || p.status === status) &&
        (!sampleOnly || p.isSample) &&
        (!giftOnly || p.giftable),
    );
  }, [products, q, cat, status, sampleOnly, giftOnly]);

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, okText?: string) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) toast("error", r.error ?? "Hata");
      else {
        if (okText) toast("ok", okText);
        router.refresh();
      }
    });

  return (
    <div className="rounded-panel border border-line bg-white">
      <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
        <label className="relative min-w-[200px] flex-1">
          <span className="sr-only">Ürün ara</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-600" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ürün ara…" className="w-full rounded-lg border border-line py-2 pl-9 pr-3 text-sm" />
        </label>
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Kategori" className="rounded-lg border border-line px-3 py-2 text-sm">
          <option value="">Tüm kategoriler</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Durum" className="rounded-lg border border-line px-3 py-2 text-sm">
          <option value="">Tüm durumlar</option>
          {Object.entries(STATUS_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 px-2 text-sm">
          <input type="checkbox" checked={sampleOnly} onChange={(e) => setSampleOnly(e.target.checked)} className="h-4 w-4 accent-forest-900" />
          Yalnızca örnek veriler
        </label>
        <label className="flex items-center gap-2 px-2 text-sm">
          <input type="checkbox" checked={giftOnly} onChange={(e) => setGiftOnly(e.target.checked)} className="h-4 w-4 accent-forest-900" />
          Yalnızca hediyelikler ({products.filter((p) => p.giftable).length})
        </label>
      </div>

      <p className="px-4 pt-3 text-xs text-ink-600" aria-live="polite">
        {list.length} ürün {pending && "· kaydediliyor…"}
      </p>

      <ul className="divide-y divide-line">
        {list.map((p) => {
          const prices = p.variants.map((v) => v.priceTry).filter((n): n is number => n != null);
          return (
            <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3 md:flex-nowrap">
              <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-cream-100">
                {p.images.find((m) => m.type === "image") ? (
                  <Image src={p.images.find((m) => m.type === "image")!.src} alt="" fill sizes="56px" className="object-cover" />
                ) : (
                  <Package className="m-4 h-6 w-6 text-ink-600" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <Link href={`/admin/urunler/${p.id}`} className="font-semibold text-forest-900 hover:underline">
                  {p.name}
                </Link>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-ink-600">
                  <span>{p.categoryName}</span>
                  <span aria-hidden>·</span>
                  <span>{p.variants.map((v) => v.label).join(" / ") || "Gramaj yok"}</span>
                  {prices.length > 0 && (
                    <>
                      <span aria-hidden>·</span>
                      <span>{new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(Math.min(...prices))}+</span>
                    </>
                  )}
                  {p.isSample && <Badge tone="warn">Örnek veri</Badge>}
                  {!p.published && <Badge>Taslak</Badge>}
                </div>
              </div>
              <select
                value={p.status}
                onChange={(e) => run(() => quickProductAction(p.id, { status: e.target.value as SerializedProduct["status"] }), "Durum güncellendi.")}
                aria-label={`${p.name} durumu`}
                className={`rounded-lg border px-2 py-1.5 text-sm font-medium ${p.status === "UNAVAILABLE" ? "border-error/40 text-error" : p.status === "AVAILABLE" ? "border-success/40 text-success" : "border-line"}`}
              >
                {Object.entries(STATUS_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <div className="flex items-center">
                <button
                  type="button"
                  className={btn.ghost}
                  onClick={() => run(() => quickProductAction(p.id, { featured: !p.featured }))}
                  aria-pressed={p.featured}
                  aria-label={p.featured ? "Çok satanlardan kaldır" : "Çok satan yap"}
                  title={p.featured ? "Çok satan" : "Çok satan yap"}
                >
                  <Star className={`h-4 w-4 ${p.featured ? "fill-gold-400 text-gold-600" : "text-ink-600"}`} />
                </button>
                <button
                  type="button"
                  className={btn.ghost}
                  onClick={() => run(() => quickProductAction(p.id, { giftable: !p.giftable }), p.giftable ? "Hediyeliklerden çıkarıldı." : "Hediyelik olarak işaretlendi.")}
                  aria-pressed={p.giftable}
                  aria-label={p.giftable ? `${p.name} hediyeliklerden çıkar` : `${p.name} hediyelik yap`}
                  title={p.giftable ? "Hediyelik" : "Hediyelik yap"}
                >
                  <Gift className={`h-4 w-4 ${p.giftable ? "text-gold-600" : "text-ink-600"}`} strokeWidth={p.giftable ? 2.5 : 2} />
                </button>
                <button
                  type="button"
                  className={btn.ghost}
                  onClick={() => run(() => quickProductAction(p.id, { freshRoasted: !p.freshRoasted }), p.freshRoasted ? "Taze kavrulmuşlardan çıkarıldı." : "Taze kavrulmuş olarak işaretlendi.")}
                  aria-pressed={p.freshRoasted}
                  aria-label={p.freshRoasted ? `${p.name} taze kavrulmuşlardan çıkar` : `${p.name} taze kavrulmuş yap`}
                  title={p.freshRoasted ? "Taze kavrulmuş" : "Taze kavrulmuş yap"}
                >
                  <Flame className={`h-4 w-4 ${p.freshRoasted ? "fill-gold-200 text-gold-600" : "text-ink-600"}`} strokeWidth={p.freshRoasted ? 2.5 : 2} />
                </button>
                <button
                  type="button"
                  className={btn.ghost}
                  onClick={() => run(() => quickProductAction(p.id, { published: !p.published }), p.published ? "Ürün siteden gizlendi." : "Ürün yayında.")}
                  title={p.published ? "Yayından kaldır" : "Yayınla"}
                >
                  <span className={`text-xs ${p.published ? "text-success" : "text-ink-600"}`}>{p.published ? "Yayında" : "Gizli"}</span>
                </button>
                {p.published && (
                  <a href={`/urun/${p.slug}`} target="_blank" rel="noopener noreferrer" className={btn.ghost} aria-label="Sitede gör" title="Sitede gör">
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
                <Link href={`/admin/urunler/${p.id}`} className={btn.ghost} aria-label="Düzenle" title="Düzenle">
                  <Pencil className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  className={`${btn.ghost} text-error`}
                  aria-label="Sil"
                  title="Sil"
                  onClick={() => confirmDanger(`“${p.name}” kalıcı olarak silinsin mi?`) && run(() => deleteProductAction(p.id), "Ürün silindi.")}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          );
        })}
        {list.length === 0 && <li className="px-4 py-10 text-center text-sm text-ink-600">Filtrelere uyan ürün yok.</li>}
      </ul>
    </div>
  );
}
