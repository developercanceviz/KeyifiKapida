"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

/** Favourite product slugs, kept in this browser (no account needed). Newest first. */
interface FavCtx {
  slugs: string[];
  count: number;
  ready: boolean;
  has: (slug: string) => boolean;
  toggle: (slug: string) => void;
  remove: (slug: string) => void;
}

const KEY = "kk_fav_v1";
const MAX = 100;
const Ctx = createContext<FavCtx | null>(null);

export function useFavorites(): FavCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useFavorites must be used inside FavoritesProvider");
  return c;
}

function read(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? Array.from(new Set(v.filter((s): s is string => typeof s === "string" && /^[a-z0-9-]{1,120}$/.test(s)))).slice(0, MAX) : [];
  } catch {
    return [];
  }
}

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const [slugs, setSlugs] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setSlugs(read());
    setReady(true);
    const onStorage = (e: StorageEvent) => e.key === KEY && setSlugs(read());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const commit = useCallback((next: string[]) => {
    setSlugs(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* private mode — favourites last for this page view */
    }
  }, []);

  const value = useMemo<FavCtx>(
    () => ({
      slugs,
      count: slugs.length,
      ready,
      has: (slug) => slugs.includes(slug),
      toggle: (slug) => commit(slugs.includes(slug) ? slugs.filter((s) => s !== slug) : [slug, ...slugs].slice(0, MAX)),
      remove: (slug) => commit(slugs.filter((s) => s !== slug)),
    }),
    [slugs, ready, commit],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
