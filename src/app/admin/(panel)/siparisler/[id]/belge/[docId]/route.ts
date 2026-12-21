import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth/server";
import { getOrderDocument } from "@/lib/orders/service";

/** Plain-text copy of a contract the buyer accepted with this order (admins only). */
export async function GET(_: Request, { params }: { params: { id: string; docId: string } }) {
  if (!(await getAdmin())) return new NextResponse("Yetkisiz", { status: 401 });
  const d = await getOrderDocument(params.id, params.docId);
  if (!d) return new NextResponse("Bulunamadı", { status: 404 });
  const header = `Onay zamanı: ${d.acceptedAt.toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })}\nMetin sürümü: ${d.version.toISOString()}\n\n`;
  return new NextResponse(header + d.content, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" } });
}
