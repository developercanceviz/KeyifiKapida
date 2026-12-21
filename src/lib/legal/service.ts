// Legal pages stored in the database (texts supplied by the shop / legal adviser).
import { cache } from "react";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { LEGAL_PAGES, isLegalSlug, type LegalSection } from "./pages";

const sectionsOf = (v: unknown): LegalSection[] =>
  (Array.isArray(v) ? v : [])
    .filter((s) => s && Array.isArray(s.body))
    .map((s) => ({ heading: typeof s.heading === "string" ? s.heading : "", body: (s.body as unknown[]).filter((b): b is string => typeof b === "string") }));

export interface LegalPageData {
  slug: string;
  title: string;
  updatedLabel: string | null;
  sections: LegalSection[];
  updatedAt: string | null;
}

export const getLegalPage = cache(async (slug: string): Promise<LegalPageData | null> => {
  if (!isLegalSlug(slug)) return null;
  const def = LEGAL_PAGES.find((p) => p.slug === slug)!;
  const row = await prisma.legalPage.findUnique({ where: { slug } });
  return { slug, title: def.title, updatedLabel: row?.updatedLabel ?? null, sections: sectionsOf(row?.sections), updatedAt: row?.updatedAt.toISOString() ?? null };
});

export async function listLegalPages(): Promise<LegalPageData[]> {
  const rows = await prisma.legalPage.findMany();
  return LEGAL_PAGES.map((p) => {
    const r = rows.find((x) => x.slug === p.slug);
    return { slug: p.slug, title: p.title, updatedLabel: r?.updatedLabel ?? null, sections: sectionsOf(r?.sections), updatedAt: r?.updatedAt.toISOString() ?? null };
  });
}

export const legalPageInput = z.object({
  updatedLabel: z.string().trim().max(40).optional().transform((v) => v || null),
  sections: z
    .array(z.object({ heading: z.string().trim().max(160), body: z.array(z.string().trim().min(1).max(20000)).min(1) }))
    .max(60),
});

export async function saveLegalPage(slug: string, raw: z.input<typeof legalPageInput>) {
  if (!isLegalSlug(slug)) throw new Error("Bilinmeyen sayfa.");
  const input = legalPageInput.parse(raw);
  const title = LEGAL_PAGES.find((p) => p.slug === slug)!.title;
  const data = { title, updatedLabel: input.updatedLabel, sections: input.sections as unknown as Prisma.InputJsonValue };
  return prisma.legalPage.upsert({ where: { slug }, update: data, create: { slug, ...data } });
}

export { contractVars } from "./pages";
