/**
 * Link-preview image for a product (WhatsApp, Instagram, Facebook…):
 * the first product photo as a 1200×630 JPEG, since not every app shows WebP.
 */
import sharp from "sharp";
import { getProduct } from "@/lib/catalog";
import { getSiteUrl } from "@/lib/site";

export const revalidate = 3600;

export async function GET(req: Request, { params }: { params: { slug: string } }) {
  const p = await getProduct(params.slug);
  const src = p?.images[0]?.src;
  if (!src) return new Response("Not found", { status: 404 });
  const base = getSiteUrl() ?? new URL(req.url).origin;
  const url = /^https:\/\//.test(src) ? src : new URL(src, base).toString();
  // Only our own files or the Vercel Blob store.
  const host = new URL(url).hostname;
  if (host !== new URL(base).hostname && !host.endsWith(".public.blob.vercel-storage.com")) return new Response("Not found", { status: 404 });
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) return new Response("Not found", { status: 404 });
  const jpeg = await sharp(Buffer.from(await res.arrayBuffer()))
    .resize(1200, 630, { fit: "cover", position: "centre" })
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();
  return new Response(new Uint8Array(jpeg), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600, s-maxage=86400" },
  });
}
