import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/primitives";
import { AccountNav } from "@/components/account/AccountNav";
import { requireCustomer } from "@/lib/customer/auth";

export const metadata: Metadata = { title: "Hesabım", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const c = await requireCustomer();
  return (
    <>
      <PageHeader title="Hesabım" lead={`Merhaba ${c.name.split(" ")[0]}.`} crumbs={[{ label: "Ana Sayfa", href: "/" }, { label: "Hesabım" }]} />
      <div className="container-site grid gap-6 py-10 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10 lg:py-14">
        <aside className="min-w-0">
          <AccountNav />
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </>
  );
}
