/** Same-site relative path for post-login redirects; never /admin or protocol-relative URLs. */
export function safeNextPath(v: string | undefined | null, fallback = "/hesabim"): string {
  const s = String(v ?? "");
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") && !s.startsWith("/admin") ? s : fallback;
}
