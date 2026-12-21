import { NextResponse } from "next/server";
import { getCustomer } from "@/lib/customer/auth";
import { getCustomerOrder, getOrderDocument } from "@/lib/orders/service";
import { documentResponse } from "@/lib/orders/document-response";

export async function GET(_: Request, { params }: { params: { seq: string; docId: string } }) {
  const c = await getCustomer();
  if (!c) return new NextResponse("Giriş yapın.", { status: 401 });
  const o = await getCustomerOrder(c.id, Number(params.seq));
  const d = o ? await getOrderDocument(o.id, params.docId) : null;
  return d ? documentResponse(d) : new NextResponse("Bulunamadı", { status: 404 });
}
