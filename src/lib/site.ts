// Adapted from ShopLamees src/lib/site.ts (single locale, no localhost fallback).

/** Public site URL from NEXT_PUBLIC_SITE_URL, or null when not configured. */
export function getSiteUrl(): string | null {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (fromEnv && /^https?:\/\//.test(fromEnv)) return fromEnv.replace(/\/+$/, "");
  // On Vercel production, fall back to the project's production domain (set by Vercel).
  const prod = process.env.VERCEL_ENV === "production" ? process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() : "";
  if (prod && /^[a-z0-9.-]+$/i.test(prod)) return `https://${prod}`;
  return null;
}

/**
 * Search engines are kept out until the owner approves real content
 * (NEXT_PUBLIC_ALLOW_INDEXING=true). The demo catalog is sample data.
 */
export function isIndexable(): boolean {
  return process.env.NEXT_PUBLIC_ALLOW_INDEXING === "true" && getSiteUrl() !== null;
}

/** Sample-data badges are visible in development, or when explicitly enabled for review builds. */
export function showSampleBadges(): boolean {
  return process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_SHOW_SAMPLE_BADGES === "true";
}
