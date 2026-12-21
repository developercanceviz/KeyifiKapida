import { requireAdmin } from "@/lib/auth/server";
import { AdminShell } from "@/components/admin/AdminShell";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  return <AdminShell user={{ email: user.email, name: user.name, role: user.role }}>{children}</AdminShell>;
}
