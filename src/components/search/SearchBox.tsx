"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Tag } from "lucide-react";
import { cn } from "@/lib/utils";

interface Suggestion {
  kind: "category" | "product";
  label: string;
  href: string;
  meta: string;
}

/** Debounced suggestions from /api/search/suggest (database-backed). */
function useSuggestions(q: string): Suggestion[] {
  const [list, setList] = useState<Suggestion[]>([]);
  useEffect(() => {
    if (q.trim().length < 2) {
      setList([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/search/suggest?q=${encodeURIComponent(q.trim())}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : { suggestions: [] }))
        .then((d) => setList(d.suggestions ?? []))
        .catch(() => {});
    }, 150);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);
  return list;
}

/** Accessible combobox: type → suggestions (products + categories) → Enter searches /arama?q=. */
export function SearchBox({
  defaultValue = "",
  autoFocus,
  tone = "light",
  className,
  onNavigate,
  placeholder = "Ürün ara…",
  large = false,
}: {
  defaultValue?: string;
  autoFocus?: boolean;
  placeholder?: string;
  /** Header search bar of the theme: taller, rounder, borderless */
  large?: boolean;
  tone?: "light" | "dark";
  className?: string;
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const id = useId();
  const listId = `${id}-list`;
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestions = useSuggestions(value);
  const showList = open && suggestions.length > 0;

  const go = (href: string) => {
    setOpen(false);
    onNavigate?.();
    router.push(href);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (showList && active >= 0) return go(suggestions[active].href);
    const q = value.trim();
    go(q ? `/arama?q=${encodeURIComponent(q)}` : "/arama");
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, suggestions.length - 1));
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

  return (
    <form role="search" onSubmit={submit} className={cn("relative", className)}>
      <label htmlFor={`${id}-input`} className="sr-only">
        Ürün ara
      </label>
      <input
        ref={inputRef}
        id={`${id}-input`}
        type="search"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && active >= 0 ? `${id}-opt-${active}` : undefined}
        autoComplete="off"
        autoFocus={autoFocus}
        placeholder={placeholder}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={onKeyDown}
        className={cn(
          "h-11 w-full rounded-lg border pl-4 pr-12 text-[15px] outline-none transition-colors",
          large && "h-[46px] rounded-xl border-transparent text-base",
          tone === "dark"
            ? "border-gold-400/40 bg-forest-900 text-white placeholder:text-cream-100/60 focus:border-gold-200"
            : "border-line bg-white text-ink-900 placeholder:text-ink-600 focus:border-forest-900",
        )}
      />
      <button
        type="submit"
        aria-label="Ara"
        className={cn(
          "absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-r-lg",
          large && "h-[46px]",
          tone === "dark" ? "text-gold-200" : "text-forest-900",
        )}
      >
        <Search aria-hidden="true" className="h-5 w-5" />
      </button>
      <ul
        id={listId}
        role="listbox"
        aria-label="Arama önerileri"
        hidden={!showList}
        className="absolute left-0 right-0 top-full z-50 mt-1 max-h-80 overflow-auto rounded-lg border border-line bg-white py-1 text-ink-900 shadow-card"
      >
        {suggestions.map((s, i) => (
          <li
            key={s.href}
            id={`${id}-opt-${i}`}
            role="option"
            aria-selected={i === active}
            onMouseDown={(e) => {
              e.preventDefault();
              go(s.href);
            }}
            onMouseEnter={() => setActive(i)}
            className={cn("flex min-h-[44px] cursor-pointer items-center gap-3 px-4 py-2", i === active && "bg-cream-100")}
          >
            {s.kind === "category" ? (
              <Tag aria-hidden="true" className="h-4 w-4 shrink-0 text-gold-600" />
            ) : (
              <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-ink-600" />
            )}
            <span className="flex-1 truncate text-sm font-medium">{s.label}</span>
            <span className="text-xs text-ink-600">{s.meta}</span>
          </li>
        ))}
      </ul>
    </form>
  );
}
