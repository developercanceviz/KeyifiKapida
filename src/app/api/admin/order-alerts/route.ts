import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth/server";
import { prisma } from "@/lib/db";
import { orderNumber } from "@/lib/orders/labels";

export const dynamic = "force-dynamic";

/**
 * Polled by the admin panel for the new-order alert.
 * ?after=<seq> → orders newer than that number (at most 5), plus the pending count.
 */
export async function GET(req: Request) {
  const user = await getAdmin();
  if (!user) return NextResponse.json({ error: "Oturum gerekli." }, { status: 401 });
  const after = Number(new URL(req.url).searchParams.get("after") ?? "");
  const [pending, latest, fresh] = await Promise.all([
    prisma.order.count({ where: { status: "PENDING" } }),
    prisma.order.findFirst({ orderBy: { seq: "desc" }, select: { seq: true } }),
    Number.isInteger(after) && after >= 0
      ? prisma.order.findMany({
          where: { seq: { gt: after } },
          orderBy: { seq: "desc" },
          take: 5,
          select: { id: true, seq: true, customerName: true, total: true, deliveryDate: true, slotStart: true, slotEnd: true },
        })
      : Promise.resolve([]),
  ]);
  return NextResponse.json(
    {
      pending,
      latestSeq: latest?.seq ?? 0,
      orders: fresh.map((o) => ({
        id: o.id,
        seq: o.seq,
        number: orderNumber(o.seq),
        customer: o.customerName,
        total: Number(o.total),
        slot: `${o.deliveryDate.toLocaleDateString("tr-TR", { day: "numeric", month: "short", weekday: "short", timeZone: "UTC" })} ${o.slotStart}–${o.slotEnd}`,
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
