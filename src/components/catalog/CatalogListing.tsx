"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { SearchX, SlidersHorizontal, X } from "lucide-react";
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
  categories = [],
  title,
  categoryMode = "tabs",
}: {
  products: Product[];
  /** Page title (h1) shown above the chips. */
  title?: string;
  /** "tabs": category pages as sticky tabs (catalog); "chips": categories filter this list (collections). */
  categoryMode?: "tabs" | "chips";
  /** Category list for pills and the category filter (catalog page). */
  categories?: { slug: string; name: string }[];
  initialQuery: CatalogQuery;
  /** On category pages the category filter is fixed and "çeşit" filters are offered. */
  lockedCategory?: string;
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
    ...(categoryMode === "chips" ? [] : state.kategori.map((v) => ({ key: "kategori" as const, value: v, label: categories.find((c) => c.slug === v)?.name ?? v }))),
    ...state.cesit.map((v) => ({ key: "cesit" as const, value: v, label: v })),
    ...state.gramaj.map((v) => ({ key: "gramaj" as const, value: v, label: v })),
  ];
  const activeCount = chips.length;

  const filters = (
    <div className="space-y-7">
      {!lockedCategory && categoryMode === "tabs" && (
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

  const kindChips = lockedCategory && kinds.length > 1 ? kinds : [];
  return (
    <div className="pb-10">
      {/* Category tabs: sticky under the header */}
      {categories.length > 0 && categoryMode === "tabs" && (
        <nav aria-label="Kategori sekmeleri" className="sticky top-0 z-30 border-b border-line bg-white lg:hidden">
          <ul className="no-scrollbar container-site flex gap-1 overflow-x-auto">
            {[{ slug: "", name: "Tümü" }, ...categories].map((c) => {
              const on = c.slug ? lockedCategory === c.slug : !lockedCategory;
              return (
                <li key={c.slug || "all"} className="shrink-0">
                  <Link
                    href={c.slug ? `/kategori/${c.slug}` : "/urunler"}
                    aria-current={on ? "page" : undefined}
                    className={cn(
                      "relative flex min-h-[48px] items-center px-3 text-[15px] font-semibold transition-colors",
                      on ? "text-ink-900 after:absolute after:inset-x-3 after:bottom-0 after:h-[3px] after:rounded-t-full after:bg-gold-400" : "text-ink-600 hover:text-ink-900",
                    )}
                  >
                    {c.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      <div className="container-site pt-4 lg:pt-6">
        {title && (
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h1 className="font-display text-[24px] font-extrabold leading-tight tracking-[-0.01em] text-ink-900 lg:text-[30px]">{title}</h1>
            <p aria-live="polite" className="shrink-0 text-[13px] text-ink-600">
              <strong className="text-ink-900">{results.length}</strong> ürün
            </p>
          </div>
        )}

        <div className="lg:grid lg:grid-cols-[230px_1fr] lg:gap-8">
          <aside aria-labelledby="filters-heading" className="hidden lg:block">
            <div className="sticky top-28 rounded-xl border border-line bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 id="filters-heading" className="font-display text-lg font-bold text-ink-900">
                  Filtreler
                </h2>
                {activeCount > 0 && (
                  <button type="button" onClick={clearAll} className="min-h-[40px] text-sm font-semibold text-forest-900 underline underline-offset-4">
                    Temizle
                  </button>
                )}
              </div>
              {filters}
            </div>
          </aside>

          <div className="min-w-0">
            {/* Chips: Tümü + kinds, then sort and filter */}
            <div className="no-scrollbar -mx-5 flex items-center gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0">
              {categoryMode === "chips" && categories.length > 1 && (
                <>
                  <button type="button" aria-pressed={state.kategori.length === 0} onClick={() => setState((s) => ({ ...s, kategori: [] }))} className={pill(state.kategori.length === 0)}>
                    Tümü
                  </button>
                  {categories.map((c) => (
                    <button key={c.slug} type="button" aria-pressed={state.kategori.includes(c.slug)} onClick={() => toggle("kategori", c.slug)} className={pill(state.kategori.includes(c.slug))}>
                      {c.name}
                    </button>
                  ))}
                </>
              )}
              {kindChips.length > 0 && (
                <>
                  <button type="button" aria-pressed={state.cesit.length === 0} onClick={() => setState((s) => ({ ...s, cesit: [] }))} className={pill(state.cesit.length === 0)}>
                    Tümü
                  </button>
                  {kindChips.map((k) => (
                    <button key={k} type="button" aria-pressed={state.cesit.includes(k)} onClick={() => toggle("cesit", k)} className={pill(state.cesit.includes(k))}>
                      {k}
                    </button>
                  ))}
                </>
              )}
              <label className="sr-only" htmlFor="catalog-sort">
                Sırala
              </label>
              <select
                id="catalog-sort"
                value={state.sirala}
                onChange={(e) => setState((s) => ({ ...s, sirala: e.target.value as SortKey }))}
                className="h-10 shrink-0 rounded-full border border-line bg-white px-3 text-[14px] font-semibold text-ink-900 outline-none focus:border-forest-900 md:ml-auto"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              {(weights.length > 1 || (!lockedCategory && categoryMode === "tabs" && categories.length > 0)) && (
                <button
                  type="button"
                  onClick={() => setSheetOpen(true)}
                  aria-haspopup="dialog"
                  aria-expanded={sheetOpen}
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-[14px] font-semibold text-ink-900 lg:hidden"
                >
                  <SlidersHorizontal aria-hidden="true" className="h-4 w-4" />
                  Filtre{activeCount > 0 ? ` (${activeCount})` : ""}
                </button>
              )}
            </div>

            {chips.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {!title && (
                  <p aria-live="polite" className="mr-1 text-sm text-ink-600">
                    <strong className="text-ink-900">{results.length}</strong> ürün
                  </p>
                )}
                {chips.map((c) => (
                  <button
                    key={`${c.key}-${c.value}`}
                    type="button"
                    onClick={() => (c.key === "q" ? setState((s) => ({ ...s, q: "" })) : toggle(c.key, c.value))}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-gold-200 px-3 text-[13px] font-semibold text-forest-950 hover:bg-gold-200/80"
                  >
                    {c.label}
                    <X aria-hidden="true" className="h-3.5 w-3.5" />
                    <span className="sr-only">filtresini kaldır</span>
                  </button>
                ))}
                {activeCount > 1 && (
                  <button type="button" onClick={clearAll} className="min-h-[34px] text-sm font-semibold text-forest-900 underline underline-offset-4">
                    Tümünü temizle
                  </button>
                )}
              </div>
            )}

            <div className="mt-3">
              {results.length > 0 ? (
                <ProductGrid products={results} priority className="lg:grid-cols-4 xl:grid-cols-5" />
              ) : (
                <StatePanel icon={SearchX} title="Eşleşen ürün bulunamadı" text="Seçili filtreleri temizleyerek tüm ürünleri yeniden görüntüleyebilirsiniz." role="status">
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
    "inline-flex h-10 shrink-0 items-center rounded-full border px-4 text-[14px] font-semibold transition-colors",
    active ? "border-forest-950 bg-forest-950 text-white" : "border-line bg-white text-ink-900 hover:border-forest-900",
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
