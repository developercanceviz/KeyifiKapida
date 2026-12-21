import { listCustomers } from "@/lib/orders/service";
import { requireAdmin } from "@/lib/auth/server";
import { CustomersManager } from "@/components/admin/CustomersManager";
import { PageTitle } from "@/components/admin/ui";

export const metadata = { title: "Müşteriler" };

export default async function CustomersPage({ searchParams }: { searchParams: { q?: string } }) {
  const [admin, customers] = await Promise.all([requireAdmin(), listCustomers(searchParams.q)]);
  return (
    <>
      <PageTitle title="Müşteriler" description="Siteye üye olan alıcılar. Kişisel veriler yalnızca sipariş işlemleri için kullanılmalıdır (KVKK)." />
      <CustomersManager customers={customers} q={searchParams.q ?? ""} isOwner={admin.role === "OWNER"} />
    </>
  );
}
