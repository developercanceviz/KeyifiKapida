"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Search, SearchX, SlidersHorizontal, X } from "lucide-react";
import { useSite } from "@/components/layout/SiteProvider";
import { ProductGrid } from "@/components/product/ProductCard";
import { StatePanel } from "@/components/ui/StatePanel";
import { useDialog } from "@/components/ui/useDialog";
import { SORT_OPTIONS, filterProducts, kindOptions, weightOptions } from "@/lib/catalog/query";
import type { CatalogQuery, Product, SortKey } from "@/lib/catalog/types";
import { GENERIC_MESSAGE, whatsappUrl } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";

interface State {
  q: string;
  kategori: string[];
  cesit: string[];
  gramaj: string[];
  sirala: SortKey;
}

function toSearch(s: State, lockedCategory?: string): string {
  const p = new URLSearchParams();
  if (s.q.trim()) p.set("q", s.q.trim());
  if (!lockedCategory && s.kategori.length) p.set("kategori", s.kategori.join(","));
  if (s.cesit.length) p.set("cesit", s.cesit.join(","));
  if (s.gramaj.length) p.set("gramaj", s.gramaj.join(","));
  if (s.sirala !== "onerilen") p.set("sirala", s.sirala);
  const qs = p.toString();
  return qs ? `?${qs}` : "";
}

export function CatalogListing({
  products,
  initialQuery,
  lockedCategory,
  searchLabel = "Ürün ara",
  categories = [],
}: {
  products: Product[];
  /** Category list for pills and the category filter (catalog page). */
  categories?: { slug: string; name: string }[];
  initialQuery: CatalogQuery;
  /** On category pages the category filter is fixed and "çeşit" filters are offered. */
  lockedCategory?: string;
  searchLabel?: string;
}) {
  const pathname = usePathname();
  const site = useSite();
  const [state, setState] = useState<State>({
    q: initialQuery.q ?? "",
    kategori: initialQuery.kategori ?? [],
    cesit: initialQuery.cesit ?? [],
    gramaj: initialQuery.gramaj ?? [],
    sirala: initialQuery.sirala ?? "onerilen",
  });
  const [sheetOpen, setSheetOpen] = useState(false);
  const sheetRef = useDialog(sheetOpen, () => setSheetOpen(false));
  const firstRender = useRef(true);

  // Keep filters in the URL (shareable, back-button friendly) without a server round-trip.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.history.replaceState(null, "", `${pathname}${toSearch(state, lockedCategory)}`);
  }, [state, pathname, lockedCategory]);

  const results = useMemo(
    () => filterProducts(products, { ...state, kategori: lockedCategory ? [] : state.kategori }),
    [products, state, lockedCategory],
  );
  const weights = useMemo(() => weightOptions(products), [products]);
  const kinds = useMemo(() => (lockedCategory ? kindOptions(products) : []), [products, lockedCategory]);

  const toggle = (key: "kategori" | "cesit" | "gramaj", value: string) =>
    setState((s) => {
      const list = s[key] as string[];
      return { ...s, [key]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value] };
    });

  const clearAll = () => setState((s) => ({ ...s, q: "", kategori: [], cesit: [], gramaj: [] }));

  const chips: { key: "kategori" | "cesit" | "gramaj" | "q"; value: string; label: string }[] = [
    ...(state.q.trim() ? [{ key: "q" as const, value: state.q, label: `“${state.q.trim()}”` }] : []),
    ...state.kategori.map((v) => ({ key: "kategori" as const, value: v, label: categories.find((c) => c.slug === v)?.name ?? v })),
    ...state.cesit.map((v) => ({ key: "cesit" as const, value: v, label: v })),
    ...state.gramaj.map((v) => ({ key: "gramaj" as const, value: v, label: v })),
  ];
  const activeCount = chips.length;

  const filters = (
    <div className="space-y-7">
      {!lockedCategory && (
        <FilterGroup legend="Kategori">
          {categories.map((c) => (
            <CheckOption key={c.slug} label={c.name} checked={state.kategori.includes(c.slug)} onChange={() => toggle("kategori", c.slug)} />
          ))}
        </FilterGroup>
      )}
      {kinds.length > 1 && (
        <FilterGroup legend="Çeşit">
          {kinds.map((k) => (
            <CheckOption key={k} label={k} checked={state.cesit.includes(k)} onChange={() => toggle("cesit", k)} />
          ))}
        </FilterGroup>
      )}
      {weights.length > 1 && (
        <FilterGroup legend="Gramaj">
          {weights.map((w) => (
            <CheckOption key={w} label={w} checked={state.gramaj.includes(w)} onChange={() => toggle("gramaj", w)} />
          ))}
        </FilterGroup>
      )}
    </div>
  );

  return (
    <div className="container-site py-8 lg:py-12">
      {/* Category pills (catalog only) */}
      {!lockedCategory && (
        <nav aria-label="Kategoriler" className="-mx-5 mb-6 overflow-x-auto px-5 md:mx-0 md:px-0">
          <ul className="flex w-max gap-2">
            <li>
              <button
                type="button"
                aria-pressed={state.kategori.length === 0}
                className={pill(state.kategori.length === 0)}
                onClick={() => setState((s) => ({ ...s, kategori: [] }))}
              >
                Tümü
              </button>
            </li>
            {categories.map((c) => (
              <li key={c.slug}>
                <Link href={`/kategori/${c.slug}`} className={pill(false)}>
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className="lg:grid lg:grid-cols-[240px_1fr] lg:gap-10">
        <aside aria-labelledby="filters-heading" className="hidden lg:block">
          <div className="sticky top-28">
            <div className="mb-5 flex items-center justify-between">
              <h2 id="filters-heading" className="font-display text-xl text-forest-900">
                Filtreler
              </h2>
              {activeCount > 0 && (
                <button type="button" onClick={clearAll} className="min-h-[44px] text-sm font-semibold text-forest-900 underline underline-offset-4">
                  Filtreleri Temizle
                </button>
              )}
            </div>
            {filters}
          </div>
        </aside>

        <div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <label htmlFor="catalog-q" className="sr-only">
                {searchLabel}
              </label>
              <input
                id="catalog-q"
                type="search"
                value={state.q}
                onChange={(e) => setState((s) => ({ ...s, q: e.target.value }))}
                placeholder={`${searchLabel}…`}
                className="h-11 w-full rounded-lg border border-line bg-white pl-10 pr-3 text-[15px] outline-none focus:border-forest-900"
              />
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-3 h-5 w-5 text-ink-600" />
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                aria-haspopup="dialog"
                aria-expanded={sheetOpen}
                className="btn flex-1 border border-line bg-white text-forest-900 lg:hidden"
              >
                <SlidersHorizontal aria-hidden="true" className="h-4 w-4" />
                Filtrele{activeCount > 0 ? ` (${activeCount})` : ""}
              </button>
              <label className="sr-only" htmlFor="catalog-sort">
                Sırala
              </label>
              <select
                id="catalog-sort"
                value={state.sirala}
                onChange={(e) => setState((s) => ({ ...s, sirala: e.target.value as SortKey }))}
                className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-white px-3 text-[15px] text-ink-900 outline-none focus:border-forest-900 sm:flex-none"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    Sırala: {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <p aria-live="polite" className="mr-2 text-sm text-ink-600">
              <strong className="text-ink-900">{results.length}</strong> ürün gösteriliyor
            </p>
            {chips.map((c) => (
              <button
                key={`${c.key}-${c.value}`}
                type="button"
                onClick={() => (c.key === "q" ? setState((s) => ({ ...s, q: "" })) : toggle(c.key, c.value))}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-forest-900/30 bg-cream-100 px-3 text-sm font-medium text-forest-900 hover:border-forest-900"
              >
                {c.label}
                <X aria-hidden="true" className="h-3.5 w-3.5" />
                <span className="sr-only">filtresini kaldır</span>
              </button>
            ))}
            {activeCount > 1 && (
              <button type="button" onClick={clearAll} className="min-h-[36px] text-sm font-semibold text-forest-900 underline underline-offset-4">
                Tümünü temizle
              </button>
            )}
          </div>

          <div className="mt-6">
            {results.length > 0 ? (
              <ProductGrid products={results} className="lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4" />
            ) : (
              <StatePanel icon={SearchX} title="Eşleşen ürün bulunamadı" text="Arama teriminizi değiştirmeyi deneyin veya seçili filtreleri temizleyerek tüm ürünleri yeniden görüntüleyin." role="status">
                <button type="button" onClick={clearAll} className="btn-primary">
                  Filtreleri Temizle
                </button>
                <a href={whatsappUrl(site.whatsappNumber, GENERIC_MESSAGE)} target="_blank" rel="noopener noreferrer" className="btn-secondary">
                  <WhatsAppIcon className="h-5 w-5" />
                  WhatsApp’tan Sor
                </a>
              </StatePanel>
            )}
          </div>
        </div>
      </div>

      {/* Mobile filter sheet */}
      <div hidden={!sheetOpen} className="fixed inset-0 z-50 lg:hidden">
        <div className="absolute inset-0 bg-forest-950/60" aria-hidden="true" onClick={() => setSheetOpen(false)} />
        <div
          ref={sheetRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="sheet-title"
          tabIndex={-1}
          className="absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-panel bg-cream-50 shadow-card"
        >
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <h2 id="sheet-title" className="font-display text-xl text-forest-900">
              Filtreler
            </h2>
            <button type="button" onClick={() => setSheetOpen(false)} aria-label="Filtreleri kapat" className="flex h-11 w-11 items-center justify-center rounded-md hover:bg-cream-100">
              <X aria-hidden="true" className="h-6 w-6" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-5">{filters}</div>
          <div className="flex gap-3 border-t border-line px-5 pt-3" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
            <button type="button" onClick={clearAll} className="btn-secondary flex-1" disabled={activeCount === 0}>
              Temizle
            </button>
            <button type="button" onClick={() => setSheetOpen(false)} className="btn-primary flex-[2]">
              {results.length} ürünü göster
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function pill(active: boolean) {
  return cn(
    "inline-flex min-h-[44px] items-center rounded-full border px-4 text-sm font-semibold transition-colors",
    active ? "border-forest-900 bg-forest-900 text-white" : "border-line bg-white text-forest-900 hover:border-forest-900",
  );
}

function FilterGroup({ legend, children }: { legend: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-ink-900">{legend}</legend>
      <div className="space-y-0.5">{children}</div>
    </fieldset>
  );
}

function CheckOption({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-md px-1 text-[15px] text-ink-900 hover:bg-cream-100">
      <input type="checkbox" checked={checked} onChange={onChange} className="h-5 w-5 rounded border-line accent-forest-900" />
      {label}
    </label>
  );
}
