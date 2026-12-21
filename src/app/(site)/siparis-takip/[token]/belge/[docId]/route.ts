import { NextResponse } from "next/server";
import { getOrderByToken, getOrderDocument } from "@/lib/orders/service";
import { documentResponse } from "@/lib/orders/document-response";

export async function GET(_: Request, { params }: { params: { token: string; docId: string } }) {
  const o = await getOrderByToken(params.token);
  const d = o ? await getOrderDocument(o.id, params.docId) : null;
  return d ? documentResponse(d) : new NextResponse("Bulunamadı", { status: 404 });
}
