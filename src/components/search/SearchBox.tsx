"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight, Clock, Flame, Search, Tag, X } from "lucide-react";
import { formatTry } from "@/lib/catalog/query";
import { cn, normalizeTr } from "@/lib/utils";

interface Item {
  kind: "category" | "product";
  label: string;
  href: string;
  meta: string;
  image?: string | null;
  price?: number | null;
  fromPrice?: boolean;
  unavailable?: boolean;
}

interface Results {
  suggestions: Item[];
  total: number;
  corrected: string | null;
}

interface Discover {
  popular: Item[];
  categories: { label: string; href: string }[];
}

const RECENT_KEY = "kk_recent_searches";

function readRecent(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 5) : [];
  } catch {
    return [];
  }
}

function saveRecent(q: string) {
  try {
    const list = [q, ...readRecent().filter((x) => normalizeTr(x) !== normalizeTr(q))].slice(0, 5);
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {
    /* private mode */
  }
}

/** Debounced, database-backed suggestions; `null` while the query is too short. */
function useResults(q: string): { results: Results | null; loading: boolean } {
  const [results, setResults] = useState<Results | null>(null);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (q.trim().length < 2) {
      setResults(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/search/suggest?q=${encodeURIComponent(q.trim())}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          setResults(d ? { suggestions: d.suggestions ?? [], total: d.total ?? 0, corrected: d.corrected ?? null } : null);
          setLoading(false);
        })
        .catch(() => {});
    }, 160);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);
  return { results, loading };
}

/** Bolds the part of `label` that matches the query (Turkish-insensitive). */
function Highlight({ label, query }: { label: string; query: string }) {
  const n = normalizeTr(label);
  const terms = normalizeTr(query).split(" ").filter((t) => t.length >= 2);
  if (n.length !== label.length || !terms.length) return <>{label}</>;
  const marks = new Array(label.length).fill(false);
  for (const t of terms) {
    let i = n.indexOf(t);
    while (i >= 0) {
      for (let k = i; k < i + t.length; k++) marks[k] = true;
      i = n.indexOf(t, i + t.length);
    }
  }
  const parts: { text: string; on: boolean }[] = [];
  for (let i = 0; i < label.length; i++) {
    const last = parts[parts.length - 1];
    if (last && last.on === marks[i]) last.text += label[i];
    else parts.push({ text: label[i], on: marks[i] });
  }
  return (
    <>
      {parts.map((p, i) =>
        p.on ? (
          <mark key={i} className="bg-transparent font-bold text-forest-900">
            {p.text}
          </mark>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

type Option = { key: string; href?: string; query?: string };

/**
 * Smart search combobox:
 * - focus with an empty box → recent searches, popular products, categories
 * - typing → ranked products (photo + price) and categories, highlighted matches,
 *   spelling correction ("fstk" → "fıstık"), and a "see all results" row
 * - ↑/↓/Enter/Esc keyboard support; "/" focuses the header search
 */
export function SearchBox({
  defaultValue = "",
  autoFocus,
  tone = "light",
  size = "md",
  shortcut,
  className,
  onNavigate,
  placeholder = "Ürün ara…",
}: {
  placeholder?: string;
  defaultValue?: string;
  autoFocus?: boolean;
  /** "dark" = field sits on a tinted header */
  tone?: "light" | "dark";
  size?: "sm" | "md";
  /** Focus with the "/" key */
  shortcut?: boolean;
  className?: string;
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const id = useId();
  const listId = `${id}-list`;
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [recent, setRecent] = useState<string[]>([]);
  const [discover, setDiscover] = useState<Discover | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const blurTimer = useRef<ReturnType<typeof setTimeout>>();
  const { results, loading } = useResults(value);
  const q = value.trim();
  const typing = q.length >= 2;

  // Recent searches refresh on every open; popular picks load once.
  useEffect(() => {
    if (!open) return;
    setRecent(readRecent());
    if (discover) return;
    fetch("/api/search/suggest?q=")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setDiscover({ popular: d.popular ?? [], categories: d.categories ?? [] }))
      .catch(() => {});
  }, [open, discover]);

  useEffect(() => {
    if (!shortcut) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || t.closest("input, textarea, select, [contenteditable]")) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shortcut]);

  // Flat list of keyboard-reachable options, in display order.
  const options: Option[] = [];
  if (typing && results) {
    if (results.corrected) options.push({ key: "corrected", query: results.corrected });
    results.suggestions.forEach((s) => options.push({ key: s.href, href: s.href }));
    options.push({ key: "all", query: results.corrected ?? q });
  } else if (!typing) {
    recent.forEach((r) => options.push({ key: `r:${r}`, query: r }));
    discover?.popular.forEach((p) => options.push({ key: p.href, href: p.href }));
  }
  const indexOf = (key: string) => options.findIndex((o) => o.key === key);
  const hasPanel = open && (typing ? !!results || loading : recent.length > 0 || !!discover?.popular.length || !!discover?.categories.length);

  const go = useCallback(
    (href: string) => {
      setOpen(false);
      setActive(-1);
      inputRef.current?.blur();
      onNavigate?.();
      router.push(href);
    },
    [onNavigate, router],
  );
  const searchFor = (text: string) => {
    const t = text.trim();
    if (t) saveRecent(t);
    setValue(t);
    go(t ? `/arama?q=${encodeURIComponent(t)}` : "/arama");
  };
  const choose = (o: Option) => {
    if (q) saveRecent(q);
    if (o.href) go(o.href);
    else if (o.query !== undefined) searchFor(o.query);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (hasPanel && active >= 0 && options[active]) return choose(options[active]);
    searchFor(results?.total && results.corrected ? results.corrected : q);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, options.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, -1));
    } else if (e.key === "Escape") {
      if (open) {
        e.stopPropagation();
        setOpen(false);
        setActive(-1);
      }
    }
  };

  const optProps = (key: string) => {
    const i = indexOf(key);
    return {
      id: `${id}-opt-${i}`,
      role: "option" as const,
      "aria-selected": i === active,
      onMouseDown: (e: React.MouseEvent) => {
        e.preventDefault();
        choose(options[i]);
      },
      onMouseEnter: () => setActive(i),
    };
  };
  const rowCls = (key: string) =>
    cn("flex min-h-[44px] cursor-pointer items-center gap-3 px-3 py-1.5", indexOf(key) === active && "bg-cream-100");

  const h = size === "sm" ? "h-10" : "h-11";

  return (
    <form role="search" onSubmit={submit} className={cn("relative", className)}>
      <label htmlFor={`${id}-input`} className="sr-only">
        Ürün ara
      </label>
      <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-600" />
      <input
        ref={inputRef}
        id={`${id}-input`}
        type="search"
        role="combobox"
        aria-expanded={hasPanel}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={hasPanel && active >= 0 ? `${id}-opt-${active}` : undefined}
        autoComplete="off"
        enterKeyHint="search"
        autoFocus={autoFocus}
        placeholder={placeholder}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => {
          clearTimeout(blurTimer.current);
          setOpen(true);
        }}
        onBlur={() => {
          blurTimer.current = setTimeout(() => setOpen(false), 120);
        }}
        onKeyDown={onKeyDown}
        className={cn(
          h,
          "w-full rounded-full border border-line pl-10 text-[16px] text-ink-900 outline-none transition-colors placeholder:text-ink-600 focus:border-forest-900 focus:bg-white focus:ring-2 focus:ring-forest-900/10 sm:text-[15px] [&::-webkit-search-cancel-button]:hidden",
          value ? "pr-20" : "pr-12",
          tone === "dark" ? "bg-cream-50" : "bg-white",
        )}
      />
      {value && (
        <button
          type="button"
          aria-label="Aramayı temizle"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            setValue("");
            setActive(-1);
            inputRef.current?.focus();
          }}
          className={cn("absolute right-10 top-0 flex w-9 items-center justify-center text-ink-600 hover:text-ink-900", h)}
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      )}
      <button
        type="submit"
        aria-label="Ara"
        className={cn(
          "absolute right-1 top-1/2 flex -translate-y-1/2 items-center justify-center rounded-full bg-forest-900 text-cream-50 hover:bg-forest-800",
          size === "sm" ? "h-8 w-8" : "h-9 w-9",
        )}
      >
        <ArrowRight aria-hidden="true" className="h-4 w-4" />
      </button>

      <div
        hidden={!hasPanel}
        className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-[min(70vh,520px)] overflow-auto overscroll-contain rounded-card border border-line bg-white py-1.5 text-ink-900 shadow-card"
      >
        <ul id={listId} role="listbox" aria-label="Arama önerileri">
          {typing && results && (
            <>
              {results.corrected && (
                <li {...optProps("corrected")} className={rowCls("corrected")}>
                  <span className="text-sm text-ink-600">
                    Bunu mu demek istediniz: <strong className="text-forest-900">{results.corrected}</strong>
                  </span>
                </li>
              )}
              {results.suggestions.map((s) => (
                <li key={s.href} {...optProps(s.href)} className={rowCls(s.href)}>
                  <Thumb item={s} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">
                      <Highlight label={s.label} query={results.corrected ?? q} />
                    </span>
                    <span className="block truncate text-xs text-ink-600">{s.unavailable ? "Şu an satışta değil" : s.meta}</span>
                  </span>
                  {typeof s.price === "number" && (
                    <span className="shrink-0 text-right text-sm font-semibold text-forest-900">
                      {s.fromPrice && <span className="block text-[11px] font-normal leading-none text-ink-600">başlayan</span>}
                      {formatTry(s.price)}
                    </span>
                  )}
                </li>
              ))}
              {results.suggestions.length === 0 && (
                <li role="presentation" className="px-4 py-3 text-sm text-ink-600">
                  “{q}” ile eşleşen ürün yok. Farklı bir kelime deneyin.
                </li>
              )}
              <li {...optProps("all")} className={cn(rowCls("all"), "mt-1 border-t border-line text-sm font-semibold text-forest-900")}>
                <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-gold-600" />
                <span className="min-w-0 flex-1 truncate">“{results.corrected ?? q}” için tüm sonuçlar</span>
                {results.total > 0 && <span className="shrink-0 text-xs font-normal text-ink-600">{results.total} ürün</span>}
              </li>
            </>
          )}
          {typing && !results && loading && (
            <li role="presentation" className="px-4 py-3 text-sm text-ink-600">
              Aranıyor…
            </li>
          )}

          {!typing && recent.length > 0 && (
            <>
              <li role="presentation" className="flex items-center justify-between px-3 pb-1 pt-1.5 text-xs font-semibold text-ink-600">
                Son aramalar
                <button
                  type="button"
                  tabIndex={-1}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    localStorage.removeItem(RECENT_KEY);
                    setRecent([]);
                    setActive(-1);
                  }}
                  className="min-h-[32px] px-1 font-medium text-forest-900 underline-offset-2 hover:underline"
                >
                  Temizle
                </button>
              </li>
              {recent.map((r) => (
                <li key={r} {...optProps(`r:${r}`)} className={rowCls(`r:${r}`)}>
                  <Clock aria-hidden="true" className="h-4 w-4 shrink-0 text-ink-600" />
                  <span className="truncate text-sm">{r}</span>
                </li>
              ))}
            </>
          )}
          {!typing && !!discover?.popular.length && (
            <>
              <li role="presentation" className="flex items-center gap-1.5 px-3 pb-1 pt-2 text-xs font-semibold text-ink-600">
                <Flame aria-hidden="true" className="h-3.5 w-3.5 text-gold-600" />
                Çok satanlar
              </li>
              {discover.popular.map((s) => (
                <li key={s.href} {...optProps(s.href)} className={rowCls(s.href)}>
                  <Thumb item={s} />
                  <span className="min-w-0 flex-1 truncate text-sm">{s.label}</span>
                  {typeof s.price === "number" && <span className="shrink-0 text-sm font-semibold text-forest-900">{formatTry(s.price)}</span>}
                </li>
              ))}
            </>
          )}
        </ul>
        {!typing && !!discover?.categories.length && (
          <div className="border-t border-line px-3 pb-2 pt-2.5">
            <p className="text-xs font-semibold text-ink-600">Kategoriler</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {discover.categories.map((c) => (
                <button
                  key={c.href}
                  type="button"
                  tabIndex={-1}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    go(c.href);
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-line px-3 text-[13px] font-medium text-forest-900 hover:border-forest-900"
                >
                  <Tag aria-hidden="true" className="h-3 w-3 text-gold-600" />
                  {c.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </form>
  );
}

function Thumb({ item }: { item: Item }) {
  if (item.kind === "category")
    return (
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-cream-100">
        <Tag aria-hidden="true" className="h-4 w-4 text-gold-600" />
      </span>
    );
  return item.image ? (
    <Image src={item.image} alt="" width={40} height={40} className={cn("h-10 w-10 shrink-0 rounded-lg bg-cream-100 object-cover", item.unavailable && "opacity-50")} />
  ) : (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-cream-100">
      <Search aria-hidden="true" className="h-4 w-4 text-ink-600" />
    </span>
  );
}
