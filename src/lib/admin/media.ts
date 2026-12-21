import { prisma } from "@/lib/db";
import type { MediaItem } from "@/components/admin/ImagePicker";

export async function listMediaItems(): Promise<MediaItem[]> {
  const rows = await prisma.media.findMany({ orderBy: { createdAt: "desc" }, take: 500, select: { id: true, url: true, alt: true } });
  return rows;
}
