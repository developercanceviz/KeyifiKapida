// Image pipeline: any upload → WebP (max 1600 px, q80) → Vercel Blob (production) or public/uploads (local dev).
import { randomBytes } from "crypto";
import { mkdir, writeFile, unlink } from "fs/promises";
import path from "path";
import sharp from "sharp";
import { put, del } from "@vercel/blob";
import { prisma } from "@/lib/db";
import { normalizeTr } from "@/lib/utils";

export const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif", "image/heic", "image/heif"];

export function slugifyFile(name: string): string {
  return normalizeTr(name.replace(/\.[a-z0-9]+$/i, "")).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "gorsel";
}

export async function saveImage(input: { data: Buffer; filename: string; contentType?: string; alt?: string }) {
  if (input.data.byteLength > MAX_UPLOAD_BYTES) throw new Error("Dosya 12 MB sınırını aşıyor.");
  if (input.contentType && !ALLOWED.includes(input.contentType)) throw new Error("Yalnızca görsel dosyaları yüklenebilir.");

  // Validates that the bytes really are an image and converts to WebP.
  const pipeline = sharp(input.data, { failOn: "error" }).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true });
  const { data, info } = await pipeline.webp({ quality: 80 }).toBuffer({ resolveWithObject: true });

  const name = `${slugifyFile(input.filename)}-${randomBytes(4).toString("hex")}.webp`;
  let url: string;
  let pathname: string;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`uploads/${name}`, data, { access: "public", contentType: "image/webp", addRandomSuffix: false });
    url = blob.url;
    pathname = blob.pathname;
  } else {
    if (process.env.VERCEL) throw new Error("Görsel yüklemek için BLOB_READ_WRITE_TOKEN ayarlanmalı.");
    const dir = path.join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, name), data);
    url = `/uploads/${name}`;
    pathname = url;
  }
  return prisma.media.create({ data: { url, pathname, alt: input.alt ?? "", width: info.width, height: info.height, size: info.size } });
}

export async function deleteImage(id: string) {
  const m = await prisma.media.findUnique({ where: { id } });
  if (!m) return;
  const inUse =
    (await prisma.productImage.count({ where: { OR: [{ url: m.url }, { poster: m.url }] } })) +
    (await prisma.category.count({ where: { imageUrl: m.url } })) +
    (await prisma.storeSettings.count({ where: { OR: [{ heroImageUrl: m.url }, { heroImageMobileUrl: m.url }, { logoUrl: m.url }] } })) +
    // extra hero slides and deal cards keep their images inside JSON lists
    (JSON.stringify((await prisma.storeSettings.findFirst({ select: { heroSlides: true, dealCards: true } })) ?? {}).includes(JSON.stringify(m.url)) ? 1 : 0);
  if (inUse > 0) throw new Error("Bu görsel bir üründe, kategoride veya mağaza ayarlarında kullanılıyor.");
  if (m.url.startsWith("https://") && process.env.BLOB_READ_WRITE_TOKEN) await del(m.url).catch(() => {});
  if (m.url.startsWith("/uploads/")) await unlink(path.join(process.cwd(), "public", m.url)).catch(() => {});
  await prisma.media.delete({ where: { id } });
}
