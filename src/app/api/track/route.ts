import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

const clip = (v: unknown, n: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, n) : null);

/** Anonymous WhatsApp-click counter. Stores only source path, product slug and variant label. */
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const source = clip(body.source, 120);
    if (!source) return new NextResponse(null, { status: 204 });
    const productSlug = clip(body.product, 120);
    // Only accept slugs that exist, so the table can't be filled with junk.
    if (productSlug && !(await prisma.product.findUnique({ where: { slug: productSlug }, select: { id: true } }))) {
      return new NextResponse(null, { status: 204 });
    }
    await prisma.enquiryEvent.create({ data: { source, productSlug, variant: clip(body.variant, 40) } });
  } catch {
    /* never fail the visitor */
  }
  return new NextResponse(null, { status: 204 });
}
