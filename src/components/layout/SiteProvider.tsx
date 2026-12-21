"use client";

import { createContext, useContext, useEffect } from "react";
import type { PublicSiteInfo } from "@/lib/settings";

const SiteContext = createContext<PublicSiteInfo | null>(null);

export function useSite(): PublicSiteInfo {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error("useSite must be used inside SiteProvider");
  return ctx;
}

/**
 * Provides store contact info to client components and records anonymous
 * WhatsApp-click counts (no cookies, no personal data) for the admin dashboard.
 */
export function SiteProvider({ value, children }: { value: PublicSiteInfo; children: React.ReactNode }) {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.("a[href^='https://wa.me/']") as HTMLAnchorElement | null;
      if (!a) return;
      const body = JSON.stringify({
        source: a.dataset.waSource || window.location.pathname,
        product: a.dataset.waProduct || undefined,
        variant: a.dataset.waVariant || undefined,
      });
      try {
        navigator.sendBeacon?.("/api/track", new Blob([body], { type: "application/json" }));
      } catch {
        /* analytics must never block the link */
      }
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}
