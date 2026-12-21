import { requireAdmin } from "@/lib/auth/server";
import { AdminShell } from "@/components/admin/AdminShell";
import { prisma } from "@/lib/db";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const pendingOrders = await prisma.order.count({ where: { status: "PENDING" } });
  return (
    <AdminShell user={{ email: user.email, name: user.name, role: user.role }} pendingOrders={pendingOrders}>
      {children}
    </AdminShell>
  );
}
