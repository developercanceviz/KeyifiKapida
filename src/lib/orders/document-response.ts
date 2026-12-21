import { NextResponse } from "next/server";

/** Plain-text copy of an accepted contract (private, never cached or indexed). */
export function documentResponse(d: { content: string; acceptedAt: Date }) {
  const header = `Onay zamanı: ${d.acceptedAt.toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })}\n\n`;
  return new NextResponse(header + d.content, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
  });
}
