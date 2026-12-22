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

// ---------------------------------------------------------------------------
// Smart search: ranking + typo tolerance ("fistik", "fstık", "lokm" all work).

function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

function relevance(p: Product, terms: string[]): number {
  const name = normalizeTr(p.name);
  const words = name.split(" ");
  let s = 0;
  for (const t of terms) {
    if (name.startsWith(t)) s += 6;
    else if (words.some((w) => w.startsWith(t))) s += 4;
    else if (name.includes(t)) s += 2;
    else if (t.length >= 4 && /[kctp]$/.test(t) && words.some((w) => w.startsWith(t.slice(0, -1)))) s += 3;
    else if (normalizeTr(p.kind ?? "").includes(t) || normalizeTr(p.categoryName).includes(t)) s += 1;
  }
  if (p.featured) s += 0.5;
  if (p.status === "unavailable") s -= 3;
  return s;
}

/**
 * Ranked search with a spelling fallback. When nothing matches, each word is
 * replaced by the closest catalog word and `corrected` holds the new query.
 */
export function smartSearch(all: Product[], q: string): { products: Product[]; corrected?: string } {
  const rank = (list: Product[], query: string) => {
    const terms = normalizeTr(query).split(" ").filter(Boolean);
    return list
      .filter((p) => matchesQuery(p, query))
      .map((p) => ({ p, s: relevance(p, terms) }))
      .sort((a, b) => b.s - a.s)
      .map((x) => x.p);
  };
  const direct = rank(all, q);
  if (direct.length || normalizeTr(q).length < 3) return { products: direct };

  // Vocabulary: normalized word → how it is written in the catalog.
  const vocab = new Map<string, string>();
  for (const p of all) {
    for (const w of [p.name, p.kind ?? "", p.categoryName].join(" ").split(/\s+/)) {
      const clean = w.replace(/[^0-9A-Za-zÇĞİÖŞÜçğıöşüâîû]/g, "");
      const n = normalizeTr(clean);
      if (n.length >= 3 && !vocab.has(n)) vocab.set(n, clean.toLocaleLowerCase("tr-TR"));
    }
  }
  let changed = false;
  const fixed = normalizeTr(q)
    .split(" ")
    .filter(Boolean)
    .map((t) => {
      if (Array.from(vocab.keys()).some((w) => w.includes(t))) return t;
      const max = t.length <= 3 ? 1 : 2;
      let best: { w: string; d: number } | null = null;
      vocab.forEach((_, w) => {
        // Compare with the whole word and with its start (typing in progress / missing letters).
        const part = (n: number) => (w.length > n ? editDistance(t, w.slice(0, n), max) + 0.5 : max + 1);
        const d = Math.min(editDistance(t, w, max), part(t.length), part(t.length + 1), part(t.length + 2));
        if (d <= max + 0.5 && (!best || d < best.d)) best = { w, d };
      });
      if (!best) return t;
      changed = true;
      return vocab.get((best as { w: string }).w)!;
    });
  if (!changed) return { products: [] };
  const corrected = fixed.join(" ");
  return { products: rank(all, corrected), corrected };
}
