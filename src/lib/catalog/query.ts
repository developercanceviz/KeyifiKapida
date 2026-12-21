// Pure, client-safe catalog helpers (no database imports).
import { normalizeTr } from "@/lib/utils";
import type { CatalogQuery, Product, SortKey } from "./types";

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "onerilen", label: "Önerilen" },
  { value: "fiyat-artan", label: "Fiyat: düşükten yükseğe" },
  { value: "fiyat-azalan", label: "Fiyat: yüksekten düşüğe" },
  { value: "puan", label: "En yüksek puan" },
  { value: "ad-artan", label: "Ada göre (A–Z)" },
  { value: "ad-azalan", label: "Ada göre (Z–A)" },
];

function searchText(p: Product): string {
  return normalizeTr([p.name, p.kind ?? "", p.categoryName, p.summary].join(" "));
}

export function matchesQuery(p: Product, q: string): boolean {
  const terms = normalizeTr(q).split(" ").filter(Boolean);
  if (terms.length === 0) return true;
  const hay = searchText(p);
  // Turkish consonant softening: "fıstık" → "fıstığı"; match on the stem too.
  return terms.every((t) => hay.includes(t) || (t.length >= 4 && /[kctp]$/.test(t) && hay.includes(t.slice(0, -1))));
}

/** Lowest shown price; products without a price go last. */
function lowPrice(p: Product, none = Infinity): number {
  const prices = p.variants.map((v) => v.priceTry).filter((n): n is number => typeof n === "number");
  return prices.length ? Math.min(...prices) : none;
}

/** Pure filter/sort used on both server (initial render) and client (instant updates). */
export function filterProducts(all: Product[], query: CatalogQuery): Product[] {
  const result = all.filter((p) => {
    if (query.q && !matchesQuery(p, query.q)) return false;
    if (query.kategori?.length && !query.kategori.includes(p.category)) return false;
    if (query.cesit?.length && !(p.kind && query.cesit.includes(p.kind))) return false;
    if (query.gramaj?.length && !p.variants.some((v) => query.gramaj!.includes(v.label))) return false;
    return true;
  });

  const collator = new Intl.Collator("tr-TR");
  const sort = query.sirala ?? "onerilen";
  return [...result].sort((a, b) => {
    if (sort === "ad-artan") return collator.compare(a.name, b.name);
    if (sort === "ad-azalan") return collator.compare(b.name, a.name);
    if (sort === "fiyat-artan") return lowPrice(a) - lowPrice(b);
    if (sort === "fiyat-azalan") return lowPrice(b, -Infinity) - lowPrice(a, -Infinity);
    if (sort === "puan") return (b.rating?.avg ?? 0) - (a.rating?.avg ?? 0) || (b.rating?.count ?? 0) - (a.rating?.count ?? 0);
    const unavailable = Number(a.status === "unavailable") - Number(b.status === "unavailable");
    if (unavailable) return unavailable;
    const feat = Number(!!b.featured) - Number(!!a.featured);
    if (feat) return feat;
    return a.categorySort - b.categorySort;
  });
}

const WEIGHT_RE = /^(\d+(?:[.,]\d+)?)\s*(g|kg)$/i;
function grams(label: string): number {
  const m = label.match(WEIGHT_RE);
  if (!m) return Number.MAX_SAFE_INTEGER;
  const n = parseFloat(m[1].replace(",", "."));
  return m[2].toLowerCase() === "kg" ? n * 1000 : n;
}

export function weightOptions(list: Product[]): string[] {
  return Array.from(new Set(list.flatMap((p) => p.variants.map((v) => v.label)))).sort((a, b) => grams(a) - grams(b));
}

export function kindOptions(list: Product[]): string[] {
  return Array.from(new Set(list.map((p) => p.kind).filter((k): k is string => !!k))).sort((a, b) => a.localeCompare(b, "tr-TR"));
}

/** Parse URL search params into a CatalogQuery. `validCategories` guards the kategori list. */
export function parseCatalogQuery(params: Record<string, string | string[] | undefined>, validCategories: string[]): CatalogQuery {
  const list = (key: string) => {
    const v = params[key];
    const raw = Array.isArray(v) ? v.join(",") : v ?? "";
    return raw.split(",").map((s) => s.trim()).filter(Boolean);
  };
  const q = typeof params.q === "string" ? params.q : undefined;
  const sirala = SORT_OPTIONS.some((o) => o.value === params.sirala) ? (params.sirala as SortKey) : undefined;
  return {
    q: q?.slice(0, 80),
    kategori: list("kategori").filter((s) => validCategories.includes(s)),
    gramaj: list("gramaj"),
    cesit: list("cesit"),
    sirala,
  };
}

export function formatTry(value: number): string {
  return new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(value);
}
