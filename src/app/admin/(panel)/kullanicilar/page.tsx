import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/server";
import { listUsers } from "@/lib/admin/services";
import { UsersManager } from "@/components/admin/UsersManager";
import { PageTitle } from "@/components/admin/ui";

export const metadata = { title: "Kullanıcılar" };

export default async function UsersPage() {
  const me = await requireAdmin();
  if (me.role !== "OWNER") redirect("/admin");
  const users = await listUsers();
  return (
    <>
      <PageTitle title="Kullanıcılar" />
      <UsersManager meId={me.id} users={users.map((u) => ({ ...u, lastLoginAt: u.lastLoginAt?.toISOString() ?? null }))} />
    </>
  );
}
